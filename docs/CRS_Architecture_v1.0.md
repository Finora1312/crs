# CRS — Software Architecture & Technical Design

**Product:** Crypto Recovery Scan Simulator (CRS)  
**Document:** Software Architecture Specification  
**Version:** 1.0  
**Date:** 7 December 2026  
**Status:** Architecture proposal for approval  
**Based on:** Approved CRS PRD v1.0  
**Architecture owner:** Software Architecture / Engineering

> **Architecture boundary:** CRS is a synthetic workflow simulator. It does not connect to a blockchain, wallet, exchange, key store, payment processor, or live email provider. All findings and monetary values are fictional. The immutable simulation disclaimer is part of the application domain and cannot be disabled by configuration.

## Document control

| Item | Decision |
|---|---|
| Product deployment model | Single deployable Next.js application plus PostgreSQL |
| Primary runtime | Long-running Node.js process in Docker |
| Background processing | In-process runner bootstrapped by `instrumentation.ts`, protected by a PostgreSQL advisory lock |
| Data layer | PostgreSQL + Prisma ORM 7 + PostgreSQL driver adapter |
| Authentication | jose-signed JWT in HTTP-only cookie; server-side user and role lookup |
| Payments | Deterministic contract, simulated authorization only; no processor SDK or card data |
| Email | Transactional outbox only; no live email delivery |
| v1 tenants | One CRS installation; no multi-tenancy |
| Local environment | Docker Compose with PostgreSQL and app container |
| Remote environment | VPS Compose; Railway as a documented app-service + PostgreSQL-service mapping |
| Serverless | Explicitly out of scope |

## Executive architecture summary

CRS will use a **modular monolith**. The user interface, API route handlers, application services, domain rules, simulation engine, adapters, and background runner live in one TypeScript repository and are deployed as one Node.js application. PostgreSQL is the durable source of truth.

A modular monolith is the right fit because the product needs transactional consistency between an order, its state transition, its customer event, its audit record, its notification, and its outbox email. Separate microservices would add distributed transaction and deployment complexity without a v1 business benefit.

The main architectural rules are:

1. Domain state transitions are defined once and executed through one application service.
2. A successful transition and its `OrderEvent` and `AuditLog` rows are committed in the same database transaction.
3. Payment attempts, report finalization, notifications, and outbox writes are idempotent and transactionally coordinated.
4. The runner operates only in the Node.js runtime and only while it owns a database-level singleton lock.
5. The same application services are used by HTTP routes, the runner, and the seeder; seed histories are not hand-constructed.
6. All currency arithmetic uses integer cents or fixed-precision values; binary floating-point is not used for persisted money.
7. Simulation identifiers, report content, email subjects, and disclaimers are governed by a fixed trust policy.

## 1. Architecture decisions and rationale

| ID | Decision | Rationale / status |
|---|---|---|
| ADR-01 | Modular monolith, not microservices | Preserves simple deployment and atomic PostgreSQL transactions. Approved architecture direction. |
| ADR-02 | PostgreSQL is the system of record | Orders, events, attempts, findings, audit, notifications, and outbox are relational and transactional. |
| ADR-03 | Add `PaymentAttempt` as the eighth entity | Resolves the PRD's seven-described/eight-claimed table mismatch and provides an auditable retry/idempotency record. Architecture recommendation. |
| ADR-04 | Use a PostgreSQL advisory lock for the runner | Prevents two app processes from executing the runner simultaneously; stronger than a process-only global flag. |
| ADR-05 | Calculate scan progress from persisted timestamps | Progress survives process restarts and does not depend on in-memory timers. |
| ADR-06 | Use compare-and-swap status updates | Prevents concurrent requests from applying the same or conflicting state transition. |
| ADR-07 | `proxy.ts` is an optimistic navigation guard only | Next.js Proxy is not the authorization boundary; each server operation verifies identity, role, and ownership. |
| ADR-08 | Use Prisma 7 with `@prisma/adapter-pg` | Prisma 7 requires a driver adapter for direct PostgreSQL access and uses `prisma.config.ts`. |
| ADR-09 | Use integer cents and fixed-scale native amounts | Avoids rounding defects in simulated quotes, totals, and refunds. |
| ADR-10 | Use a fixed disclaimer constant and centralized output helpers | Prevents UI, JSON, HTML, and email surfaces from drifting or omitting the honesty layer. |
| ADR-11 | Use a separate report builder and HTML renderer | JSON, page rendering, and HTML download consume the same canonical report object. |
| ADR-12 | One active runner per deployment in v1 | Keeps the runner simple; a database advisory lock provides a guard if an operator accidentally starts a second app instance. |

### 1.1 Technology baseline

| Layer | v1 baseline | Notes |
|---|---|---|
| Web framework | Next.js 16.x, App Router | Active LTS line; use Node.js runtime for database routes and runner. |
| ORM | Prisma ORM 7.x | Supported GA line; keep Prisma CLI, client, and adapter on the compatible 7.x family. |
| Database driver | `pg` + `@prisma/adapter-pg` | Prisma 7 PostgreSQL driver adapter. |
| Runtime | Node.js 24.x | Maintenance LTS baseline chosen for compatibility and stability; verify in CI. |
| Language | TypeScript 5.5 target | Retain as specified if the pinned Next/Prisma/toolchain matrix passes CI. |
| CSS | Tailwind CSS 3.4 | Retain original v1 target. |
| Authentication | jose 5.x + bcryptjs 2.4.x | Preserve specified package families; verify latest compatible patch and advisories. |
| Validation | Zod 3.23.x | Preserve specified target and centralize schemas. |
| Unit/integration tests | Vitest | Required suites from PRD. |
| Browser E2E | Playwright | Added for real customer/admin browser journeys. |
| Package manager | npm | Commit `package-lock.json`; do not commit multiple lockfiles. |
| Container | Docker multi-stage build + Compose | Same production image on local and VPS. |

Exact package patch versions are an implementation-time lockfile decision after a clean install, compatibility test, security advisory check, build, and test run. Do not use floating `latest` tags in the committed manifest or Docker image. The technology support status must be rechecked immediately before the initial dependency lock.

## 2. System context and trust boundaries

### 2.1 External actors

- **Visitor:** views the landing page and simulation explanation; may register or log in.
- **Customer:** owns and operates their own simulated cases.
- **Admin / Operations:** views all cases and operational history; performs legal, reasoned interventions.
- **System:** the runner and application services that validate, quote, progress, finalize, and notify.

### 2.2 Explicitly absent external integrations

The v1 runtime has no outbound integration to:

- Bitcoin, Ethereum, Solana, TRON, or any other blockchain RPC/indexer/explorer.
- Wallet software, hardware wallets, exchanges, custodians, or key derivation libraries.
- Stripe, card gateways, bank rails, or cryptocurrency payment providers.
- SES, Postmark, SendGrid, SMTP, or other live email service.

The only required infrastructure connection is PostgreSQL. Optional container health checks and host-level reverse proxy/HTTPS are deployment infrastructure, not business integrations.

### 2.3 Sensitive-data boundary

The intake form may describe an incident type such as a lost seed phrase or private key. It must never ask for or accept the underlying secret as an intended field. The form must explicitly warn against entering seed phrases, private keys, passwords, recovery codes, or exchange credentials. The consent text must include an affirmation that none of those secrets have been submitted. Obvious credential-like patterns may be rejected as a best-effort defense, but the product must not claim perfect secret detection.

Do not write raw intake notes, addresses, passwords, cookies, JWTs, or authorization headers to application logs. Public wallet identifiers are optional intake data and must be treated as potentially sensitive user data.

## 3. Logical architecture

### 3.1 Layer responsibilities

| Layer | Responsibilities | Must not do |
|---|---|---|
| Presentation | Next.js pages, Server Components, client forms/trackers, accessible design system | Direct database access from client components; encode business rules only in UI |
| API / transport | Route handlers, request parsing, authentication context, response/error mapping | Reimplement state machine rules or trust client-supplied role/owner fields |
| Application services | Use cases: register, create order, pay, cancel, transition, advance scan, finalize, report, notify, seed | Own framework-specific UI behavior |
| Domain | State graph, pricing, quote expiry, phase schedule, finding rules, report contract, trust constants | Make network calls, query Prisma, depend on React or Next.js |
| Infrastructure | Prisma repositories, PostgreSQL, payment simulator, outbox, clock, RNG implementation, runner lock | Make product decisions or bypass application services |
| Operations | Structured logging, readiness, seed/reset commands, admin console, runbook procedures | Claim real revenue, real recoveries, or real payment execution |

### 3.2 Dependency direction

Presentation and runner call application services. Application services depend on domain interfaces and infrastructure ports. Infrastructure implements those ports. Domain modules remain pure and independently testable.

```mermaid
flowchart TD
  Browser[Browser] --> Next[Next.js App Router]
  Next --> Transport[Route handlers and Server Components]
  Transport --> App[Application services]
  Runner[Instrumentation runner] --> App
  Seeder[Seed command] --> App
  App --> Domain[Pure domain rules]
  App --> Ports[Repository and adapter ports]
  Ports --> Prisma[Prisma 7 repository]
  Ports --> Pay[Simulated payment adapter]
  Ports --> Mail[Transactional email outbox]
  Ports --> Clock[Clock and deterministic RNG]
  Prisma --> DB[(PostgreSQL)]
  Runner --> Lock[PostgreSQL advisory lock]
  Lock --> DB
```

### 3.3 Repository boundaries

- UI code imports typed application DTOs and client-safe schemas only.
- Server-only modules are marked and never imported into client bundles.
- Route handlers call a use case and map known domain errors to HTTP status codes.
- The runner calls the same use cases as API requests; it does not contain a second state machine.
- Prisma calls are located in repositories or transactional application services, not scattered across pages.

## 4. Runtime and deployment architecture

### 4.1 Local Docker Compose topology

```mermaid
flowchart TB
  User[Browser] -->|HTTP / HTTPS| App[CRS app container\nNext.js Node.js process]
  App -->|TCP 5432| DB[(PostgreSQL container)]
  App --> Runner[In-process scan runner]
  Runner -->|Prisma queries + advisory lock| DB
  DB --> Vol[(Persistent named volume)]
  Host[Docker host] -->|Published port 3000| App
```

Compose services:

- `db`: PostgreSQL with a named persistent volume, health check using `pg_isready`, and no public port requirement by default.
- `app`: production-style Docker image, Node.js server, migrations applied by a controlled startup command, seed executed only when explicitly enabled for a clean demo environment, port 3000.

The `app` service must wait for database health before migration/startup. Do not combine uncontrolled seed execution with every container restart. The seed command must be idempotent and explicitly gated for local/demo usage.

### 4.2 Docker image

Use a multi-stage Dockerfile:

1. **Dependencies stage:** install from the committed lockfile with `npm ci`; run Prisma generate.
2. **Build stage:** copy source and generated Prisma client; run lint/typecheck/tests as build or CI gates; build Next.js.
3. **Runtime stage:** minimal Node.js 24 image; include only standalone Next.js output, required static assets, Prisma migration artifacts, and runtime dependencies; run as a non-root user.

Use Next.js standalone output for the self-hosted Node server. Ensure `instrumentation.ts`, generated Prisma client, `pg`, `@prisma/adapter-pg`, and Prisma runtime files are correctly included in the output. This must be verified by a clean production-image smoke test, not assumed from the local dev server.

### 4.3 Runner startup

`instrumentation.ts` exports `register()`. It checks `process.env.NEXT_RUNTIME === "nodejs"`, then dynamically imports the runner bootstrap. The bootstrap:

1. Checks `RUNNER_ENABLED`.
2. Uses a `globalThis` guard to prevent duplicate timers during development hot reload.
3. Opens a dedicated PostgreSQL connection and attempts a session-level advisory lock with a stable CRS lock key.
4. Starts the one-second tick loop only if the lock is acquired.
5. Retains the lock connection for the runner lifetime. If it disconnects, processing pauses and the runner must reacquire the lock before resuming.
6. Uses an `isTickRunning` guard so a slow tick cannot overlap the next tick in the same process.
7. Logs startup, lock ownership, per-tick summaries, per-order failures, and shutdown using structured logs.

The lock is a safety control, not a license to scale the application horizontally in v1. Deploy one app instance. Before a multi-instance deployment, move processing to a dedicated worker or distributed queue and complete a separate scale-out design.

### 4.4 Railway mapping

Do not claim Railway executes the project's Compose file unchanged. Document two Railway services: an app service built from the same Dockerfile/image and a managed PostgreSQL service. Inject the database URL, auth secret, app URL, and simulation variables. Keep the runner enabled on exactly one app instance. VPS deployment uses the Compose file and the same image.

### 4.5 Health endpoints

- `GET /api/health/live`: process is alive; should not depend on database availability.
- `GET /api/health/ready`: checks database connectivity and required startup configuration. Return 503 when not ready.
- Runner status (enabled, lock acquired, last successful tick, last error timestamp) is included in admin/system diagnostics, not exposed publicly without need.

## 5. Domain model and database design

### 5.1 Resolution of the entity-count discrepancy

The verbal specification says eight tables but describes seven entities. The architecture adds **PaymentAttempt** as entity eight. This is a deliberate, narrow addition because payment failures, retries, authorization references, idempotency keys, and concurrent pay requests need their own durable record. The payment adapter remains a simulated 300 ms adapter; the extra entity does not introduce a payment processor or card data.

### 5.2 Entity relationship overview

```mermaid
erDiagram
  USER ||--o{ ORDER : owns
  ORDER ||--o{ FINDING : produces
  ORDER ||--o{ ORDER_EVENT : records
  ORDER ||--o{ PAYMENT_ATTEMPT : authorizes
  USER ||--o{ NOTIFICATION : receives
  ORDER o|--o{ NOTIFICATION : relates_to
  USER o|--o{ AUDIT_LOG : acts
  ORDER o|--o{ OUTBOX_EMAIL : triggers
  USER ||--o{ AUDIT_LOG : actor
```

### 5.3 Canonical entities

| Entity | Important fields | Relationships / constraints |
|---|---|---|
| `User` | `id`, normalized unique `email`, `name`, `passwordHash`, `role`, `credits`, `createdAt`, `updatedAt` | Owns orders and notifications; optional audit actor. Password hash is never returned. |
| `Order` | `id`, unique `publicId`, `userId`, status, tier, wallet type, subject/contact, incident type/date, optional public address/notes, consent timestamp/version, quote cents/currency/expiry, payment reference/paid timestamp, immutable simulation seed, progress/current phase/index, scan duration/start/finish/delivery timestamps, total found cents/count, safe error code/message, report JSON/schema version, created/updated timestamps | Belongs to User; has findings, events, payment attempts, notifications, audit target and outbox messages. Indexed by owner/status/created time. |
| `Finding` | `id`, `orderId`, stable fingerprint, chain, synthetic identifier, native amount as fixed precision, native asset, simulated USD cents, transaction count, last activity, score, status, notes, `isSynthetic=true` | Belongs to Order; index by order. No real network validation or RPC lookup. |
| `OrderEvent` | `id`, `orderId`, type `STATUS` or `PHASE`, safe customer-visible message, JSON payload, dedupe key, timestamp | Belongs to Order; ordered by timestamp and id. |
| `PaymentAttempt` | `id`, `orderId`, idempotency key, adapter name `SIMULATOR`, amount cents, status `PENDING/SUCCEEDED/FAILED/SUPERSEDED`, payment reference, safe failure code, requested/completed timestamps | Belongs to Order; unique `(orderId, idempotencyKey)`; indexed by order and created time. No card or bank fields. |
| `Notification` | `id`, `userId`, optional `orderId`, channel `IN_APP`, title/body, readAt, dedupe key, createdAt | Belongs to User and optionally Order; unread index by user/readAt. |
| `AuditLog` | `id`, optional `actorId`, actor role `CUSTOMER/ADMIN/SYSTEM`, action, target type/id, optional metadata, timestamp | Actor relation uses `SET NULL` to preserve history if an account is later removed; indexed by target and time. |
| `OutboxEmail` | `id`, optional orderId, recipient, subject, body, status `PENDING/SENT/FAILED`, dedupe key, sentAt, createdAt | Optional Order relation; unique dedupe key; never sent to an external provider in v1. |

### 5.4 Enumerations

- `Role`: `CUSTOMER`, `ADMIN`.
- `Tier`: `BASIC`, `STANDARD`, `DEEP`.
- `WalletType`: `BTC`, `ETH`, `SOL`, `MULTI`.
- `IncidentType`: `LOST_SEED_PHRASE`, `LOST_PRIVATE_KEY`, `FORGOTTEN_PASSWORD`, `WRONG_ADDRESS`, `EXCHANGE_FAILURE`, `OTHER`.
- `OrderStatus`: `SUBMITTED`, `VALIDATED`, `QUOTED`, `AWAITING_PAYMENT`, `PAID`, `QUEUED`, `SCANNING`, `ANALYZING`, `REPORT_READY`, `DELIVERED`, `CANCELLED`, `FAILED`, `REFUNDED`.
- `FindingStatus`: `CANDIDATE`, `VERIFIED`, `UNRECOVERABLE`.
- `OrderEventType`: `STATUS`, `PHASE`.
- `PaymentAttemptStatus`: `PENDING`, `SUCCEEDED`, `FAILED`, `SUPERSEDED`.
- `OutboxStatus`: `PENDING`, `SENT`, `FAILED` (v1 normally remains `PENDING`; `SENT` is reserved for a future approved delivery adapter and must not imply live delivery today).

### 5.5 Data types and indexes

- Money: store integer cents (`Int` for bounded v1 amounts) and explicit currency `USD`.
- Native token amounts: store as PostgreSQL `NUMERIC` / Prisma `Decimal` at chain-appropriate precision; calculate using integer base units/BigInt before formatting.
- Scores and progress: integer values with database/application constraints from 0 to 100.
- Timestamps: store UTC; display in the user's browser locale with explicit time-zone formatting.
- JSON: report JSON and bounded event/audit metadata; never place secrets or full unredacted authorization context in JSON metadata.
- Key indexes: `User.email`; `Order.publicId`, `(userId, createdAt)`, `(status, updatedAt)`; `Finding(orderId)`; `OrderEvent(orderId, createdAt)`; `PaymentAttempt(orderId, idempotencyKey)` unique and `(orderId, createdAt)`; `Notification(userId, readAt, createdAt)`; `AuditLog(targetType, targetId, createdAt)` and `createdAt`; `OutboxEmail(dedupeKey)` unique and `(status, createdAt)`.

### 5.6 Seed scenario construction

A clean demo seed creates the exact seven lifecycle examples below using the same application services as a normal request. Order transitions, events, and audit history must come from `transitionOrder()` and runner services, not hand-inserted history rows.

| Scenario | Owner | Tier / wallet | Required resulting status | Construction path |
|---|---|---|---|---|
| 1 | demo | STANDARD / MULTI | DELIVERED | Intake → quote → seeded successful attempt → queued → runner phases → report → delivered |
| 2 | customer | DEEP / SOL | DELIVERED | Same full lifecycle with a different tier and wallet type |
| 3 | demo | BASIC / BTC | SCANNING | Intake → simulated successful payment → queued → runner starts; `startedAt` is set so the tracker shows progress |
| 4 | customer | STANDARD / ETH | AWAITING_PAYMENT | Intake and quote only |
| 5 | demo | BASIC / BTC | CANCELLED | Intake → quote → awaiting payment → customer cancellation |
| 6 | customer | DEEP / MULTI | FAILED | Intake → payment → queue/scan → system failure transition with safe reason |
| 7 | demo | STANDARD / SOL | REFUNDED | Complete delivery lifecycle, followed by admin refund transition |

Seed accounts are `admin@crs.local / admin12345`, `demo@crs.local / demo12345`, and `customer@crs.local / customer12345`. The demo user has 100 credits; credits do not affect v1 payment logic. Seed execution is idempotent and only enabled for local/demo. A reset command must refuse `NODE_ENV=production`.

### 5.7 Deletion and retention

No customer-facing delete-account or retention automation is specified for v1. Preserve operational history and avoid cascading hard-delete of orders or audit records. Before a public production deployment, approve retention period, user deletion/anonymization policy, backup retention, and restore-point objective. The local demo reset is a separate destructive operation and must refuse to run in production.

## 6. Order state machine

### 6.1 Legal transition graph

| Current state | Legal next states |
|---|---|
| `SUBMITTED` | `VALIDATED`, `CANCELLED`, `FAILED` |
| `VALIDATED` | `QUOTED`, `CANCELLED`, `FAILED` |
| `QUOTED` | `AWAITING_PAYMENT`, `CANCELLED` |
| `AWAITING_PAYMENT` | `PAID`, `CANCELLED`, `FAILED` |
| `PAID` | `QUEUED`, `REFUNDED` |
| `QUEUED` | `SCANNING`, `CANCELLED`, `FAILED` |
| `SCANNING` | `ANALYZING`, `FAILED`, `CANCELLED` |
| `ANALYZING` | `REPORT_READY`, `FAILED` |
| `REPORT_READY` | `DELIVERED`, `FAILED` |
| `DELIVERED` | `REFUNDED` |
| `FAILED` | `REFUNDED` |
| `CANCELLED` | None |
| `REFUNDED` | None |

`FAILED` is terminal for customer polling, but remains eligible for an administrator refund where a successful simulated payment exists. `CANCELLED` and `REFUNDED` are terminal.

```mermaid
stateDiagram-v2
  [*] --> SUBMITTED
  SUBMITTED --> VALIDATED
  SUBMITTED --> CANCELLED
  SUBMITTED --> FAILED
  VALIDATED --> QUOTED
  VALIDATED --> CANCELLED
  VALIDATED --> FAILED
  QUOTED --> AWAITING_PAYMENT
  QUOTED --> CANCELLED
  AWAITING_PAYMENT --> PAID
  AWAITING_PAYMENT --> CANCELLED
  AWAITING_PAYMENT --> FAILED
  PAID --> QUEUED
  PAID --> REFUNDED
  QUEUED --> SCANNING
  QUEUED --> CANCELLED
  QUEUED --> FAILED
  SCANNING --> ANALYZING
  SCANNING --> CANCELLED
  SCANNING --> FAILED
  ANALYZING --> REPORT_READY
  ANALYZING --> FAILED
  REPORT_READY --> DELIVERED
  REPORT_READY --> FAILED
  DELIVERED --> REFUNDED
  FAILED --> REFUNDED
```

### 6.2 Actor permissions

| Transition type | Actor | Rule |
|---|---|---|
| Intake validation, quote, awaiting payment | `SYSTEM` | Executed during order creation service. |
| `AWAITING_PAYMENT → PAID` | `CUSTOMER` | Customer initiated a successful simulated authorization; must have an unexpired quote. |
| `PAID → QUEUED` and scan/report stages | `SYSTEM` | Only application/runner service. |
| Customer cancellation | `CUSTOMER` | Own order only; only before `startedAt` is set and only from a legal pre-scan status. |
| Operational intervention | `ADMIN` | Must choose a legal successor and provide a non-empty reason. |
| Failure transitions | `SYSTEM` or `ADMIN` | Safe reason required; system failures store a normalized code and safe message. |
| Refund transitions | `ADMIN` | Requires a successful `PaymentAttempt` and paid timestamp; refund is simulated and never calls a processor. |

### 6.3 Business guards beyond the graph

A transition may be legal in the graph and still fail a business guard:

- `PAID` requires a successful `PaymentAttempt`, `paymentReference`, and `paidAt`.
- `QUEUED` requires `paidAt` and a successful simulated payment.
- `SCANNING` requires `scanDurationMs` and a non-null `startedAt` to be set in the same transaction.
- `REPORT_READY` requires persisted findings and a report JSON object containing the canonical disclaimer.
- `DELIVERED` requires `REPORT_READY`, a valid report object, and successful creation of the delivery notification/outbox records.
- `REFUNDED` requires evidence of a prior successful simulated payment. Record `refundedAt` and refunded amount; do not make a processor call.
- Customer cancellation from `QUEUED` is allowed only if scanning has not started (`startedAt IS NULL`).

### 6.4 Single transition service

Every status transition calls one `transitionOrder(tx, command)` application function. It:

1. Loads the current order within the transaction.
2. Verifies actor permission and target state.
3. Checks legal graph edge and business guards.
4. Performs a compare-and-swap update using `(id, expectedStatus)`; update count must equal one.
5. Writes one customer-facing `OrderEvent`.
6. Writes one ops-facing `AuditLog` with actor role, action, reason and safe metadata.
7. Creates any transition-specific notification and outbox email using dedupe keys.
8. Commits all writes atomically.

If any step fails, the entire transition transaction rolls back. The server returns HTTP 409 for stale state or illegal transition. Admin reason is required and bounded (recommended 10–500 characters); it is recorded in the audit metadata and an appropriately sanitized customer event where relevant.

### 6.5 Phase changes and audit

A phase change is not an `OrderStatus` transition. It writes a `PHASE` `OrderEvent` for the customer timeline and an `AuditLog` action such as `order.phase.changed` attributed to `SYSTEM`. This gives the operations console a complete trace of the seven-phase simulation without conflating phase labels with lifecycle states.

## 7. Pricing and simulated payment architecture

### 7.1 Pricing

Base prices:

| Tier | Base cents | Display |
|---|---:|---:|
| BASIC | 2900 | $29.00 |
| STANDARD | 7900 | $79.00 |
| DEEP | 19900 | $199.00 |

`MULTI` applies a multiplier of 1.35. Calculate `round(baseCents * 135 / 100)` using integer arithmetic. Examples: STANDARD + MULTI = 10,665 cents ($106.65), BASIC + MULTI = $39.15, DEEP + MULTI = $268.65. Other wallet types use the unmodified tier base. Quote expiration is exactly 30 minutes from quote creation.

### 7.2 Payment adapter contract

`payments.ts` exposes a small interface such as:

```ts
export type AuthorizationResult =
  | { ok: true; reference: string; authorizedAt: Date }
  | { ok: false; code: "SIMULATED_DECLINE"; message: string };

export interface PaymentAdapter {
  authorize(input: {
    orderPublicId: string;
    amountCents: number;
    currency: "USD";
    attemptId: string;
  }): Promise<AuthorizationResult>;
}
```

The simulator waits 300 ms by default, applies `PAYMENT_FAIL_RATE` (0–1, default 0 for predictable demos), and creates a synthetic reference on success. It receives no card fields and makes no network calls. Tests set failure rate to controlled extremes rather than relying on random outcomes.

### 7.3 Payment request and idempotency

`POST /api/orders/:id/pay` requires an `Idempotency-Key` header. The server creates or retrieves a `PaymentAttempt` scoped to `(orderId, idempotencyKey)`. A repeated request with the same key returns the stored attempt result and must not simulate another authorization. A new key may represent a retry after a failed attempt.

On adapter success, a transaction locks/reloads the order, confirms it is still `AWAITING_PAYMENT` and the quote is still valid, marks the attempt `SUCCEEDED`, stores the reference and paid timestamp on the order, and transitions `AWAITING_PAYMENT → PAID → QUEUED`. Concurrent attempts cannot produce more than one effective paid transition; a losing successful simulation is marked `SUPERSEDED` and cannot overwrite the order payment reference. If a process stops after creating a `PENDING` attempt but before storing the adapter result, a retry with the same key returns its pending state; after a bounded stale-attempt timeout (recommended 30 seconds), the service marks it `FAILED` with `AUTHORIZATION_INTERRUPTED` and permits a new idempotency key.

On adapter failure, the attempt becomes `FAILED`; the order stays `AWAITING_PAYMENT`, with no `paidAt`, payment reference, or queued transition. Return HTTP 402 with a safe message. An expired quote returns HTTP 409 without authorization.

### 7.4 Refunds and metrics

A refund is an ops lifecycle action. It changes order status to `REFUNDED`, stores refund timestamp/amount and writes an event/audit record. It does not contact a payment provider. Admin metrics label all values simulated and show gross simulated paid, simulated refunded, and simulated net (gross minus refunded) separately. Average turnaround uses `paidAt` to `reportDeliveredAt` for delivered cases and is labeled a simulated operational metric.

## 8. Background runner and scan processing

### 8.1 Phase schedule

| Index | Phase | Progress end |
|---:|---|---:|
| 1 | Chain index snapshot | 10% |
| 2 | Address derivation sweep | 32% |
| 3 | Ledger reconciliation | 52% |
| 4 | Cluster and heuristic matching | 72% |
| 5 | Balance verification | 86% |
| 6 | Recoverability scoring | 96% |
| 7 | Report assembly | 100% |

Default `SIM_DURATION_MS=60000`; fast mode `SIM_DURATION_MS=10000`; default `SIM_TICK_MS=1000`. There is no UI control. The runner snapshots the chosen duration to `Order.scanDurationMs` when scanning begins so an environment change does not alter an in-flight case.

### 8.2 Tick algorithm

Each tick:

1. Acquires the process-local non-overlap guard and verifies advisory-lock ownership.
2. Queries a bounded batch (up to 50) of `QUEUED`, `SCANNING`, or `ANALYZING` orders.
3. Processes each order using application services and transaction guards.
4. For `QUEUED`, transitions to `SCANNING`, stores `startedAt`, `scanDurationMs`, phase index 0, progress 0, and emits the initial phase event.
5. For `SCANNING` / `ANALYZING`, computes elapsed progress as `min(100, floor(elapsedMs / scanDurationMs * 100))` from persisted timestamps.
6. Emits every phase boundary crossed since the stored phase index, in sequence, even if a delayed tick crosses several boundaries.
7. At 96% transitions `SCANNING → ANALYZING`.
8. At 100% runs idempotent report finalization.
9. Releases the process-local guard. The database advisory lock remains held for the runner lifetime.

### 8.3 Restart and concurrency behavior

- No scan state depends on in-memory timers.
- On process restart, the runner finds eligible persisted orders and recomputes progress from `startedAt` and `scanDurationMs`.
- A scan already past its duration is finalized on the next tick.
- Atomic compare-and-swap state updates prevent stale work from overwriting a newer state.
- Only one app instance should have `RUNNER_ENABLED=true`; advisory locking is a safety net.
- One order's failure is isolated, logged with its public ID and safe error code, and does not stop the rest of the batch.

### 8.4 Idempotent finalization

Finalization must be safe to run more than once. It checks the current state and whether a report already exists. In a single transaction it generates/replaces findings only when finalization has not committed; stores report JSON and summary; sets progress to 100, phase to Report assembly, and `finishedAt`; transitions `ANALYZING → REPORT_READY → DELIVERED`; sets `reportDeliveredAt`; and writes events, audit, notification, and outbox records with unique dedupe keys. If the transaction rolls back, none of those changes persist. If it committed, a later runner tick sees the delivered state and does nothing.

## 9. Deterministic simulation and report architecture

### 9.1 Random number generation

Use FNV-1a to hash the immutable order seed into a 32-bit seed, then feed a deterministic Mulberry32 PRNG. Wrap it in a small `Rng` class with `float`, inclusive `int`, `bool`, and `pick` helpers. All generation uses one seeded RNG instance and never uses `Math.random()` or current wall-clock time for finding content.

### 9.2 Finding ranges and score mapping

| Tier | Finding count |
|---|---:|
| BASIC | 2–4 |
| STANDARD | 4–7 |
| DEEP | 7–11 |

| Finding score | Status |
|---|---|
| 70–98 | VERIFIED |
| 35–69 | CANDIDATE |
| 18–34 | UNRECOVERABLE |

Reference USD values remain the explicitly simulated constants from the PRD: BTC $64,000; ETH $3,100; SOL $150; USDT $1. Each receives deterministic ±5% jitter. These are demonstration constants, not live market quotes. Finding balances use the specified ranges: BTC 0.004–0.75; ETH 0.05–4.5; SOL 0.5–120; USDT_TRC20 50–9,000. Transaction count is 1–340. Last activity is 3–2,200 days before the immutable order creation timestamp.

### 9.3 Exact arithmetic

Generate native amounts in integer base units (or fixed-scale integer units), and use BigInt/integer basis-point arithmetic for price jitter and cents conversion. Persist native values as fixed-precision PostgreSQL `NUMERIC` / Prisma `Decimal` and USD amounts as integer cents. This preserves deterministic results and avoids binary float drift.

### 9.4 Deterministic fields versus generated metadata

Deterministic for identical seed + tier + wallet type: finding count, synthetic identifiers, chain selection, native amounts, USD cents, transaction counts, last-activity dates relative to order creation, recoverability scores, status, notes, and stable finding fingerprints.

Non-deterministic metadata allowed: database row IDs and report `generatedAt`. The report schema documents this distinction. Tests compare the full deterministic finding contract and total, not database IDs or report generation timestamp.

### 9.5 Chain mapping ambiguity

The PRD currently maps an `ETH` wallet type to findings on ETH plus a double-weighted `USDT_TRC20` pseudo-chain. TRC20 is a TRON token standard, not an Ethereum token standard. The v1 schema should not silently misrepresent this. **Recommendation D-09:** normalize `network` and `asset` separately; represent Ethereum USDT as `network=ETH, asset=USDT, tokenStandard=ERC20`, and TRON USDT as `network=TRON, asset=USDT, tokenStandard=TRC20`. The approved finding contract can still show chain/network and token details. This changes the PRD's current `Chain` enum and needs product approval before implementation.

### 9.6 Synthetic identifier namespace

**Recommendation D-02:** use a visibly invalid simulation prefix such as `SIM:BTC:...`, `SIM:ETH:...`, `SIM:SOL:...`, or `SIM:TRON:...`. Retain recognizable chain-like formatting after the prefix for visual demonstration, but never output an unprefixed copyable network address. Display the prefix in full in UI, JSON, and HTML. This is PRD decision D-02 and needs product approval before implementation.

### 9.7 Report contract

Report JSON is versioned, for example `schemaVersion: "crs.report.v1"`, and includes:

- report generation metadata and public order ID;
- tier, wallet type, incident type and methodology;
- summary counts and integer-cent simulated totals;
- verified/candidate/unrecoverable breakdown;
- per-network/per-chain breakdown;
- findings with synthetic identifier, chain/network, asset, native amount, USD cents, score, status, last activity, transaction count, notes, and `isSynthetic: true`;
- next-step suggestions framed as simulator output;
- immutable `disclaimer` with the exact canonical text.

The report builder returns a typed object. Report page and JSON endpoint render that same object. The HTML renderer escapes every dynamic value, uses inline CSS only, contains no JavaScript or remote assets, and always renders the disclaimer in a highlighted box. Download responses set an attachment filename, HTML content type, private/no-store caching, and safe headers.

## 10. Immutable honesty layer and notification architecture

### 10.1 Canonical disclaimer

Store the canonical disclaimer in a server-side constant in a trust module. It is not an environment variable, feature flag, admin preference, tenant option, or database field that can be edited. The API/report layer always injects it at serialization time.

**Canonical text:**

> SIMULATION NOTICE: This report contains synthetic data produced by CRS. No blockchain was queried, no wallet was accessed, and no cryptocurrency was located or recovered. Addresses, balances, transactions, scores, and conclusions are fictional and must not be used for financial, legal, tax, or recovery decisions. CRS v1 is a demonstration and training simulator, not a recovery service.

### 10.2 Required surfaces

1. Landing page and intake consent flow.
2. Persistent banner on the customer report page.
3. `disclaimer` field in every report JSON response and stored report object.
4. Highlighted disclaimer box in every HTML download.
5. Every outbox email body, including payment/failure/delivery messages.
6. Tests that assert exact canonical text on all surfaces and verify it cannot be suppressed by configuration.

Every outbox email subject begins with `[SIMULATION]`. Centralized `buildOutboxEmail()` appends the canonical disclaimer and enforces the subject prefix; feature code must not construct email rows directly.

### 10.3 Notification events

- Report-ready: in-app notification and outbox record.
- Delivered: in-app notification and outbox record.
- Failed: in-app notification and outbox record with a safe failure reason.
- Other transitions may create a customer-facing status event without an email unless explicitly defined.

Notification and outbox writes occur in the same transaction as the status transition and use dedupe keys. In v1, outbox rows remain pending; console mode may log a redacted summary for local inspection but must not transmit messages.

## 11. API architecture

All Route Handlers use the Node.js runtime. Request bodies are validated with Zod; the API never trusts role, user ID, price, quote, progress, or status supplied by the browser. Responses use a stable envelope.

### 11.1 Error envelope

```json
{
  "error": {
    "code": "ORDER_STATE_CONFLICT",
    "message": "This order can no longer be paid in its current state."
  },
  "requestId": "req_..."
}
```

Known error mapping:

| HTTP | Use |
|---:|---|
| 400 | Invalid body/query/field validation |
| 401 | Missing/expired/invalid session or invalid credentials |
| 402 | Simulated payment authorization failure |
| 403 | Authenticated but forbidden / order ownership violation |
| 404 | Resource not found |
| 409 | Expired quote, idempotency conflict, stale version, illegal transition, report not ready |
| 429 | Rate limit reached |
| 500 | Unexpected internal error; client receives safe message and request ID |

### 11.2 Endpoint catalogue

| Method | Endpoint | Access | Use |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create customer and session |
| POST | `/api/auth/login` | Public | Verify credentials and issue session |
| POST | `/api/auth/logout` | Authenticated | Clear session cookie |
| GET | `/api/me` | Authenticated | Current user and unread count |
| GET | `/api/orders` | Customer | List own orders, bounded pagination |
| POST | `/api/orders` | Customer | Validate intake, create/quote order, move to awaiting payment |
| GET | `/api/orders/:id` | Owner or admin | Order detail, events, progress, findings when available |
| POST | `/api/orders/:id/pay` | Owner | Simulated authorization; requires `Idempotency-Key` |
| POST | `/api/orders/:id/cancel` | Owner, eligible state | Cancel before scan starts |
| GET | `/api/orders/:id/report` | Owner or admin | Versioned report JSON when delivered |
| GET | `/api/orders/:id/report/download` | Owner or admin | Standalone HTML attachment |
| GET | `/api/notifications` | Customer | Recent notifications |
| POST | `/api/notifications/:id/read` | Owner | Mark own notification read |
| GET | `/api/admin/orders` | Admin | Bounded order list/filter |
| GET | `/api/admin/orders/:id` | Admin | Order, user, findings, events, audit, attempts |
| POST | `/api/admin/orders/:id/transition` | Admin | Legal transition plus mandatory reason |
| GET | `/api/admin/metrics` | Admin | Simulated revenue, status counts, turnaround |
| GET | `/api/admin/audit` | Admin | Recent system audit records |
| GET | `/api/admin/outbox` | Admin | Inspect outbox messages |
| GET | `/api/health/live` | Public or infra | Liveness |
| GET | `/api/health/ready` | Infra | Readiness including DB connectivity |

### 11.3 Pagination and response shaping

- Customer orders: default page size 20, maximum 100, newest first; use cursor pagination for stable continuation.
- Admin orders: default 50, maximum 200; optional status filter and search by public ID/email.
- Outbox and audit views: bounded page size and cursor; never return unbounded rows.
- Avoid returning private simulation seed, password hash, JWT, internal stack trace, or raw database metadata to customers.
- Admin detail can expose the simulation seed only if a deliberate diagnostics use case is approved; default response omits it.

### 11.4 Transaction boundaries

- Order creation and its initial transitions/events/audits: one transaction.
- Payment attempt creation: transaction; simulated wait outside the DB transaction; final payment result and PAID/QUEUED transitions: one transaction.
- Admin transition and event/audit/notification/outbox side effects: one transaction.
- Scan phase/progress update and event/audit record: one transaction per order advancement.
- Report findings, report JSON, final transitions, notifications, and outbox: one finalization transaction.

## 12. Authentication, authorization, and application security

### 12.1 Session token

Use jose to sign a JWT with `AUTH_SECRET` (minimum 32 bytes). Claims: `sub` (user ID), `role` (role snapshot), `iss`, `aud`, `iat`, `exp`, and `jti`. Token lifetime: 12 hours for v1; no refresh-token system. Session is stored in an HTTP-only cookie.

Cookie policy:

- Name: `crs_session`.
- `HttpOnly=true`.
- `Secure=true` in production.
- `SameSite=Lax`.
- `Path=/`.
- `Max-Age=43200` seconds.

On every protected server operation, verify the token then reload the user by `sub` and use the database role. Do not trust the JWT role alone; this makes admin demotion effective before token expiry. Logout clears the cookie. Since v1 uses stateless JWTs, a stolen token is not individually revocable before expiry; the 12-hour lifetime is the accepted v1 limitation. A later Session table/revocation design is a separate decision.

### 12.2 Authorization functions

Central helpers:

- `getSession()` — verifies cookie and returns an authenticated principal.
- `requireUser()` — rejects unauthenticated requests.
- `requireAdmin()` — checks current database role.
- `assertOrderOwnerOrAdmin(orderId, principal)` — checks owner/admin access.

Every API route, report download, server action, server-rendered protected page, and data loader uses these helpers or an equivalent explicit policy. `proxy.ts` may redirect unauthenticated navigation for user experience but is not a security control.

### 12.3 Password and credential controls

- bcryptjs password hash; use an explicit work factor selected by performance/security testing.
- Enforce password length and byte limits compatible with bcrypt (maximum 72 input bytes).
- Normalize email to lowercase and trim before uniqueness checks.
- Never return or log password hashes.
- Rate-limit registration/login and sensitive mutation endpoints.
- Seeded passwords are local/demo-only. Production startup must refuse known default admin credentials or require deployment-time override and first-login rotation.
- `.env`, secrets, auth keys, generated test credentials, and database dumps containing user data are excluded from Git.

### 12.4 CSRF, XSS, and input validation

- Use SameSite cookie settings and validate request `Origin` against `APP_URL` for state-changing browser requests.
- Require JSON content type for JSON mutations; disable permissive CORS.
- Validate all bodies, params, search filters, and query values with Zod on the server.
- Escape all dynamic content in generated HTML; use React's safe rendering and avoid `dangerouslySetInnerHTML` for user content.
- Render wallet/address and note fields as text, not HTML or active links.
- Apply length limits and output encoding to names, notes, public IDs, error reasons, and admin reasons.
- Use safe `Content-Disposition` filenames and private/no-store caching on customer reports.

### 12.5 Rate limits and abuse controls

Use a small server-side rate limiter for authentication, payment authorization, registration, and admin mutations. In-process limits are adequate only for the v1 single-instance topology; apply host/reverse-proxy limits for public deployments. Do not introduce Redis in v1 solely for rate limiting. Record request IDs and safe rate-limit events, not credential content.

### 12.6 Secrets and logging

Validate configuration at process startup using Zod. Required variables include `DATABASE_URL`, `AUTH_SECRET`, and `APP_URL`. Validate numeric ranges for simulation duration, tick interval, and payment failure rate. The disclaimer is deliberately excluded from configuration. Structured logs contain timestamp, level, request ID, route/use case, order public ID, actor role, and safe error code. Do not log request bodies by default.

## 13. Environment configuration

| Variable | Required/default | Validation / meaning |
|---|---|---|
| `DATABASE_URL` | Required | PostgreSQL connection URL. |
| `AUTH_SECRET` | Required | At least 32 bytes; never commit. |
| `APP_URL` | Required outside local test | Canonical public origin for CSRF checks and links. |
| `NODE_ENV` | Standard | `development`, `test`, or `production`. |
| `SIM_DURATION_MS` | `60000` | Positive integer; `10000` for demo fast mode; environment-only. |
| `SIM_TICK_MS` | `1000` | Positive integer; runner cadence. |
| `PAYMENT_FAIL_RATE` | `0` | Decimal from 0 to 1; default predictable demo. |
| `EMAIL_MODE` | `outbox` | `outbox` or `console`; neither delivers real email. |
| `RUNNER_ENABLED` | `true` in app container | Enables startup attempt; database advisory lock elects one runner. |
| `SEED_DEMO_DATA` | `false` | Local/demo only; controlled explicitly, not on every restart. |
| `ALLOW_DEMO_RESET` | `false` | Must be false in production; protects destructive reset command. |
| `LOG_LEVEL` | `info` | Structured log verbosity. |

No environment variable may disable or replace the canonical disclaimer, alter the fixed pricing catalog, enable a real payment provider, or enable blockchain connections in v1.

## 14. Repository structure

```text
crs/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (customer)/
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── orders/new/page.tsx
│   │   │   ├── orders/[id]/page.tsx
│   │   │   └── orders/[id]/report/page.tsx
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   ├── orders/[id]/page.tsx
│   │   │   ├── audit/page.tsx
│   │   │   └── outbox/page.tsx
│   │   └── api/...
│   ├── components/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── orders/
│   │   ├── admin/
│   │   ├── reports/
│   │   └── ui/
│   ├── domain/
│   │   ├── orders/state-machine.ts
│   │   ├── pricing/pricing.ts
│   │   ├── scan/phases.ts
│   │   ├── simulation/rng.ts
│   │   ├── simulation/findings.ts
│   │   └── reports/report-contract.ts
│   ├── server/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── runner/
│   │   ├── reports/
│   │   ├── notifications/
│   │   ├── audit/
│   │   ├── outbox/
│   │   ├── admin/
│   │   └── env/
│   ├── lib/
│   │   ├── shared/schemas/
│   │   ├── shared/dto/
│   │   └── shared/errors/
│   └── styles/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── fixtures/
├── docs/
│   ├── architecture/
│   └── runbooks/
├── instrumentation.ts
├── proxy.ts
├── prisma.config.ts
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── next.config.ts
├── package.json
├── package-lock.json
├── README.md
└── RUNBOOK.md
```

The exact file tree may adjust during implementation, but domain and server boundaries must remain. Do not put Prisma calls in React client components. Do not duplicate state-machine logic in API handlers or the runner.

## 15. Prisma 7 implementation notes

- Use Prisma ORM 7 with the `prisma-client` generator and an explicit generated-client output path.
- Configure the CLI datasource URL in root `prisma.config.ts`.
- Use `@prisma/adapter-pg` and `pg` in the Node.js application; instantiate one `PrismaClient` for the process and reuse it.
- Create a single server-only database module with development global caching to avoid hot-reload connection storms.
- Keep migrations committed and apply them with a controlled deployment/start command (`prisma migrate deploy`).
- Use `prisma migrate dev` only in development; never run it in production container startup.
- Run `prisma generate` during image build after dependencies and schema are copied.
- Use transactions for state transition and side effects; use raw SQL only for documented PostgreSQL-specific operations such as advisory locks and any partial/functional index not expressible in Prisma.
- Ensure the runtime image contains the generated client and adapter packages.

## 16. Testing architecture and release gates

### 16.1 Unit tests (Vitest)

- State graph legality, terminal states, actor authorization and business guards.
- Pricing constants, MULTI multiplier, rounding and quote expiry.
- FNV/Mulberry RNG repeatability and boundary behavior.
- Finding count ranges, chain selection, synthetic namespace, score/status rules, amount bounds, fixed-point totals, stable last-activity dates.
- Seven phase boundaries and fast-mode crossing behavior.
- Report schema, canonical disclaimer, HTML escaping, and email disclaimer enforcement.

### 16.2 Integration tests (Vitest + real PostgreSQL test database)

- Registration, login, logout, role lookup and cookie behavior.
- Customer owner isolation and admin authorization.
- Order creation transaction and initial history.
- Successful, failed, retried, expired and concurrent payment attempts.
- Every legal and illegal state transition.
- Transaction rollback leaves no partial event/audit/notification/outbox records.
- Scan progression, all phase events/audits, restart recovery, and idempotent finalization.
- Report JSON/HTML endpoints and disclaimer presence.
- Notification ownership, admin metrics, audit and outbox inspection.

### 16.3 Browser end-to-end tests (Playwright)

- New customer register → intake → consent → quote → simulated payment → live scan → report → HTML download.
- Admin login → order inspection → legal transition with reason → event/audit verification.
- Payment decline and retry.
- Customer A cannot access Customer B's order/report/notification.
- Mobile viewport and keyboard navigation for critical flows.

### 16.4 Required commands

The implementation should provide scripts equivalent to:

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
npm audit --omit=dev
```

Exact script names are finalized with package setup. Test output is recorded only after execution. No green output, end-to-end walkthrough, Docker success, or production deployment may be claimed before it is performed.

## 17. Operational model and recovery

### 17.1 Monitoring/logging

- Structured JSON logs to stdout/stderr for container aggregation.
- Request IDs across route handler, application service, and logs.
- Order public ID and actor role in operational events.
- Runner lock acquisition/loss, tick duration, processed count, per-order failures, last successful tick.
- Database connection/readiness health.
- Avoid PII and credentials in logs.

### 17.2 Database backups

Runbook must document a PostgreSQL backup command, restore procedure, and verification. Retention schedule and production RPO/RTO remain policy decisions until approved. Local Compose named volume is persistence, not a backup.

### 17.3 Stuck-order triage

- Compare status, `updatedAt`, `startedAt`, `scanDurationMs`, and last phase event.
- Check runner lock ownership and last successful tick.
- Inspect runner logs by order public ID.
- If intervention is required, use the admin console and a mandatory reason; do not edit the database status manually.
- Confirm both OrderEvent and AuditLog are present after intervention.

### 17.4 Outbox triage

V1 does not send emails. Inspect pending outbox rows and verify `[SIMULATION]` subject and canonical disclaimer. Do not manually mark messages sent to make a dashboard appear healthy. Future email delivery requires a separate approved adapter and dispatch worker design.

### 17.5 Scaling boundary

The in-process runner is single-deployment/single-runner v1 architecture. Before horizontal scaling, separate the runner into a worker service or adopt a durable queue/lease and prove idempotent processing across workers. The state transition service and domain contract should remain the same.

## 18. Implementation epics and dependency order

| Epic | Scope | Depends on | Exit condition |
|---|---|---|---|
| E01 Foundation | Next app, TypeScript, styling, Prisma 7 adapter, config, Docker skeleton | Architecture approval | Clean build and DB connection |
| E02 Data/auth | Schema, migrations, auth, role/owner helpers, seeded accounts | E01 | Auth and access-control tests pass |
| E03 Domain core | Pricing, state machine, transition/audit/event services, payment attempts | E02 | Unit/integration invariants pass |
| E04 Customer journey | Landing, intake, dashboard, order tracker, notifications | E03 | Customer Playwright flow works |
| E05 Runner/simulation | Instrumentation, advisory lock, phases, RNG, findings, finalization | E03 | Runner restart/phase tests pass |
| E06 Reports/outbox | JSON report, HTML download, disclaimer enforcement, email outbox | E05 | All report/email honesty tests pass |
| E07 Operations console | Admin dashboard, detail, transitions, metrics, audit, outbox | E03–E06 | Admin Playwright flow works |
| E08 Demo seed/docs | Seven lifecycle orders, reset command, README, RUNBOOK | E02–E07 | Clean seed produces complete genuine histories |
| E09 Release QA | Security, accessibility, performance, Compose E2E, dependency audit | E01–E08 | All release gates verified and documented |

## 19. Open architecture/product decisions requiring sign-off

The identifiers below retain the PRD decision-log numbering. New architecture issues are added as D-09 and D-10.

| ID | Topic | Recommendation / current treatment | Status |
|---|---|---|---|
| D-01 | Source says eight tables but describes seven entities | Add `PaymentAttempt` as the eighth entity for retries, authorization references, and idempotency; adapter remains simulated only. | Architecture recommendation; approve with this document. |
| D-02 | Synthetic identifier namespace | Prefix all generated identifiers with `SIM:` and prohibit unprefixed copyable network addresses. | Requires product sign-off before findings implementation. |
| D-03 | Seeded credentials | Preserve exact credentials for local/demo seed only; production must refuse known default admin credential or require secure override and credential rotation. | Security requirement; no change to local credentials. |
| D-04 | Retention and deletion | Define retention, account anonymization/deletion, and backup retention before public production. | Open policy requirement; does not block local implementation. |
| D-05 | Outbox viewer | Include an admin outbox inspection screen as part of the full ops experience. | Included in v1 architecture. |
| D-06 | TypeScript and supporting packages | Preserve the specified package families/targets where compatible; verify TypeScript 5.5 against Next/Prisma, then pin exact patches in one lockfile. | Implementation compatibility gate. |
| D-07 | Admin transition options | Show only currently legal successors while retaining authoritative server-side validation. | Included in v1 architecture. |
| D-08 | `PAYMENT_FAIL_RATE` default | Default to zero for predictable seeded demos; tests explicitly exercise failure. | Included in v1 configuration. |
| D-09 | ETH wallet and USDT_TRC20 mapping | Normalize network and asset; use USDT ERC20 on Ethereum and USDT TRC20 on TRON. | Requires product sign-off because report schema and chain pool change. |
| D-10 | Session revocation | Accept 12-hour stateless JWT expiry for v1; revisit database-backed sessions if per-session revocation is required. | Architecture recommendation; document residual risk. |

### Decisions that do not block architecture

- Outbox viewer is included in the full operations console.
- `PAYMENT_FAIL_RATE` defaults to 0 for predictable seeded demos; tests force failure cases.
- Admin UI shows only legal successor states; server validates again.
- Exact dependency patch versions are pinned after CI verification.
- V1 remains English-only and single-tenant.

## 20. Phase 3 exit criteria

Phase 3 is complete when:

- Modular-monolith architecture and deployment topology are approved.
- The eight-entity schema (including the PaymentAttempt proposal) is agreed.
- State graph, actor permissions, business guards, transaction semantics, and audit behavior are explicit.
- Runner singleton, restart, monotonic progress, phase event and finalization strategies are defined.
- Payment and report contracts are documented.
- Security boundaries and server-side authorization strategy are explicit.
- API catalogue and response conventions are stable.
- Repository tree and testing strategy are agreed.
- Product decisions D-02 (synthetic identifier namespace) and D-09 (network/asset mapping) are approved or resolved with an alternative.

**Current Phase 3 status:** Architecture specification prepared for review. No source code, database migrations, test results, Docker startup, or end-to-end verification is being claimed in this phase.

## Appendix A — Canonical output policy checklist

| Surface | Required behavior |
|---|---|
| Landing page | Visible simulation explanation and no-recovery statement |
| Intake | Explicit consent; never ask for secrets |
| Customer report page | Persistent highlighted canonical disclaimer |
| Report JSON | `disclaimer` field always present |
| Downloaded HTML | Highlighted canonical disclaimer always rendered |
| Every outbox body | Canonical disclaimer included |
| Every outbox subject | Begins `[SIMULATION]` |
| Finding identifier | Clearly synthetic namespace pending D-02 approval |
| Admin metrics | All monetary values explicitly labeled simulated |
| Emails/outbox | No real provider send path in v1 |

## Appendix B — Official technical references

Checked 7 December 2026. Recheck support policies and package compatibility at implementation lock time.

1. [Next.js Support Policy](https://nextjs.org/support-policy)
2. [Next.js Proxy convention](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
3. [Next.js Instrumentation](https://nextjs.org/docs/app/guides/instrumentation)
4. [Prisma ORM Release Status](https://www.prisma.io/docs/orm/release-status)
5. [Prisma ORM 7 Client setup](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/introduction)
6. [Prisma ORM 7 PostgreSQL driver](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers)
7. [Prisma ORM 7 upgrade guide](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7)
8. [Node.js Release Schedule](https://github.com/nodejs/Release)

---

**End of CRS Software Architecture Specification v1.0**