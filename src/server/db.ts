import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  crsPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  // Vercel's pooled URL is intended for short-lived/serverless web requests.
  // Keep DATABASE_URL as the fallback for local development and single-process hosts.
  const connectionString =
    process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL_POOLED or DATABASE_URL is required before accessing the database.",
    );
  }
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.crsPrisma) {
    globalForPrisma.crsPrisma = createPrismaClient();
  }
  return globalForPrisma.crsPrisma;
}

// Defer Prisma initialization until a route actually accesses the database.
// Next.js can then collect route configuration without build-time secrets.
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getPrismaClient();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
