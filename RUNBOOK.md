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
