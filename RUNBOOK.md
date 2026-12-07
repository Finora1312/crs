# CRS Runbook

## Current state

CRS is under active development. This runbook is expanded as migrations, seed data, runner recovery, Docker Compose and deployment support are implemented. Do not use the project as a real recovery service.

## Simulation safety
- Never enter or store a seed phrase, private key, wallet password or exchange credential.
- Payment is simulated; do not enter card data.
- Any balances, identifiers, findings or scores are synthetic and are not evidence of recoverable cryptocurrency.
- The canonical simulation disclosure must remain visible in every report and all outbox emails.

## Developer setup (target)
1. Use Node.js 26.14.0.
2. Clone `https://github.com/Finora1312/crs.git`.
3. Copy `.env.example` to `.env`.
4. Set `AUTH_SECRET` to a random value of at least 32 bytes.
5. Start the application and PostgreSQL with `docker compose up --build` after the Compose setup is complete.

## Destructive local database reset
When Compose and migrations are complete, the supported reset sequence is:

```bash
docker compose down -v
docker compose up --build
```

**Warning:** `docker compose down -v` deletes the local PostgreSQL volume and its data.

## Single-runner deployment boundary
CRS uses an in-process runner and PostgreSQL advisory-lock leadership. Run a single application instance unless and until the runner is moved to a distributed queue or explicit single-worker deployment policy. The lock prevents concurrent runner leadership; it does not remove all other multi-instance deployment concerns.

## Future integrations (not enabled in v1)
- A real payment provider is a future integration point only; no provider is active.
- A real email delivery provider is not active; v1 uses an inspectable outbox.
- No blockchain indexer is active; CRS findings remain synthetic.
- A distributed job queue is a future scaling option.


## Local Docker Compose startup

The supported local runtime is a persistent Node.js process plus PostgreSQL. From a clean clone:

```bash
cp .env.example .env
# Edit AUTH_SECRET and POSTGRES_PASSWORD before sharing the machine or network.
docker compose up --build
```

The app container waits for PostgreSQL health, applies checked-in Prisma migrations, runs the guarded demo seed and starts the Next.js Node server. The runner is initialized by `instrumentation.ts` and uses a PostgreSQL advisory lock to ensure only one process advances cases.

Open `http://localhost:3000`. The API health check is `GET /api/health`; it reports database readiness and runner leadership without exposing secrets.

## Local demo accounts and sample cases

Demo seeding is enabled by default for local Compose through `SEED_DEMO_DATA=true`. The seed script creates:

- `admin@crs.local` / `admin12345`
- `demo@crs.local` / `demo12345`
- `customer@crs.local` / `customer12345`

It creates two delivered cases with different scan tiers and wallet types, one in-progress multi-chain scan, one awaiting payment, one cancelled, one failed, and one refunded. Status histories are generated through the same transition service used by live requests. The scan-in-progress example will eventually complete.

**Never expose these local demo credentials on a public server.** Set `SEED_DEMO_DATA=false` in the environment for any non-demo deployment. Use a private, random `AUTH_SECRET` (at least 32 bytes) and a unique strong `POSTGRES_PASSWORD`. Do not commit the real `.env` file.

## Destructive local reset

Only for a disposable local demo database:

```bash
docker compose down -v
docker compose up --build
```

The `-v` flag deletes the PostgreSQL data volume. It is not a routine restart command and must not be used where stored cases need to be retained.

## Operational checks

- **Health:** open `/admin/health` as an administrator or request `/api/health`. Confirm database status is healthy and runner leadership is held by one process.
- **Stalled case:** inspect current status, `startedAt`, progress and runner last error. Check application logs. Apply a legal admin transition with a written reason only after investigating the cause.
- **Payment issue:** inspect the payment-attempt record and idempotency key. A declined attempt is recorded as `FAILED` while the case stays `AWAITING_PAYMENT`; a new attempt uses a new idempotency key. No real money is charged.
- **Report issue:** verify findings and report JSON exist before a case can enter `REPORT_READY` or `DELIVERED`. The finalizer is idempotent and uses the order's stored deterministic seed.
- **Outbox:** inspect `/admin/outbox`. Messages remain pending in v1; the app does not send emails externally.
- **Audit:** customer-visible `OrderEvent` records are separate from internal `AuditLog` records. Do not expose AuditLog to customer routes.

## Single-runner deployment constraint

CRS v1 is a single-deployable modular monolith. PostgreSQL advisory locks protect the in-process runner so only one app instance leads at a time, but this does not make horizontal scaling a supported production topology. Before running multiple app instances, move scan execution into a dedicated worker or queue and keep a single writer/leader strategy. Do not deploy serverless or Vercel functions as the scan runner.

## Security limitations and production checklist

- JWT sessions expire after 12 hours. A stolen stateless JWT cannot be individually revoked before its expiry in v1.
- The current rate limiter is process-local. Use a shared rate-limit backend and a proxy with sanitized client IP forwarding before public multi-instance operation.
- Configure `APP_URL` to the exact HTTPS origin; same-origin write checks depend on this value.
- Keep secure cookie behavior enabled behind HTTPS.
- Demo seed accounts must be disabled outside a local demonstration. Provision real admin users securely.
- Never ask for, store or log seed phrases, private keys, wallet passwords or exchange credentials.
- No blockchain API, wallet provider, payment processor or outbound email provider is enabled.
- Stripe is only a future payment-adapter integration point described in this runbook; it is not installed or active in CRS v1.
