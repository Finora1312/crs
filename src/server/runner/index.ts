import "server-only";

import { Pool, type PoolClient } from "pg";
import { prisma } from "@/server/db";
import { advanceOrder } from "@/server/runner/advance";

const LOCK_KEY_A = 0x435253; // "CRS"
const LOCK_KEY_B = 0x52554e; // "RUN"

type RunnerState = {
  started: boolean;
  running: boolean;
  timer?: NodeJS.Timeout;
  pool?: Pool;
  client?: PoolClient;
  ownsLock: boolean;
  stopping: boolean;
  lastTickAt: Date | null;
  lastError: string | null;
};

const globalRunner = globalThis as typeof globalThis & {
  __crsRunnerState?: RunnerState;
};

function getTickMs(): number {
  const raw = Number(process.env.SIM_TICK_MS ?? "1000");
  if (!Number.isInteger(raw) || raw < 250 || raw > 60_000) {
    throw new Error("SIM_TICK_MS must be an integer between 250 and 60000.");
  }
  return raw;
}

async function ensureLockConnection(state: RunnerState): Promise<boolean> {
  if (state.stopping) return false;

  if (!state.pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required to start the scan runner.");
    state.pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5000 });
  }

  if (!state.client) {
    state.client = await state.pool.connect();
    state.client.on("error", (error) => {
      console.error("CRS runner advisory-lock connection error", error);
      state.ownsLock = false;
      state.client = undefined;
    });
  }

  if (state.ownsLock) {
    await state.client.query("SELECT 1");
    return true;
  }

  const result = await state.client.query(
    "SELECT pg_try_advisory_lock($1, $2) AS locked",
    [LOCK_KEY_A, LOCK_KEY_B],
  );
  state.ownsLock = Boolean(result.rows[0]?.locked);
  return state.ownsLock;
}

async function runTick(state: RunnerState): Promise<void> {
  if (state.running || state.stopping) return;
  state.running = true;

  try {
    const isLeader = await ensureLockConnection(state);
    if (!isLeader) return;

    const activeOrders = await prisma.order.findMany({
      where: { status: { in: ["QUEUED", "SCANNING", "ANALYZING"] } },
      orderBy: { updatedAt: "asc" },
      take: 50,
      select: { id: true, status: true },
    });

    state.lastError = null;
    for (const order of activeOrders) {
      try {
        await advanceOrder(order.id, order.status);
      } catch (error) {
        state.lastError = error instanceof Error ? error.message : "Unknown case processing error.";
        console.error("CRS runner could not advance case", order.id, error);
      }
    }
  } catch (error) {
    state.lastError = error instanceof Error ? error.message : "Unknown runner error.";
    console.error("CRS runner tick failed; it will retry on the next tick.", error);
    if (state.client) {
      state.client.release(true);
      state.client = undefined;
      state.ownsLock = false;
    }
  } finally {
    state.lastTickAt = new Date();
    state.running = false;
  }
}

export async function stopRunner(): Promise<void> {
  const state = globalRunner.__crsRunnerState;
  if (!state || state.stopping) return;
  state.stopping = true;
  if (state.timer) clearInterval(state.timer);

  try {
    if (state.client && state.ownsLock) {
      await state.client.query("SELECT pg_advisory_unlock($1, $2)", [LOCK_KEY_A, LOCK_KEY_B]);
    }
  } catch (error) {
    console.error("CRS runner could not release advisory lock cleanly.", error);
  } finally {
    state.client?.release();
    state.client = undefined;
    state.ownsLock = false;
    await state.pool?.end().catch(() => undefined);
    globalRunner.__crsRunnerState = undefined;
  }
}

export async function startRunner(): Promise<void> {
  if (process.env.RUNNER_ENABLED === "false") {
    console.info("CRS scan runner disabled by RUNNER_ENABLED.");
    return;
  }
  if (globalRunner.__crsRunnerState?.started) return;

  const state: RunnerState = {
    started: true,
    running: false,
    ownsLock: false,
    stopping: false,
    lastTickAt: null,
    lastError: null,
  };
  globalRunner.__crsRunnerState = state;

  try {
    const tickMs = getTickMs();
    state.timer = setInterval(() => {
      void runTick(state);
    }, tickMs);
    state.timer.unref();

    process.once("SIGTERM", () => void stopRunner());
    process.once("SIGINT", () => void stopRunner());

    // Try immediately; if Postgres is still starting or another runner owns the lock,
    // the interval retries without advancing any cases until leadership is acquired.
    await runTick(state);
    console.info("CRS scan runner started.");
  } catch (error) {
    console.error("CRS scan runner could not start; the next server boot can retry.", error);
    await stopRunner();
  }
}
