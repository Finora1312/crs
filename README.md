# CRS — Crypto Recovery Scan Simulator

CRS is a simulation-only web application for demonstrating a cryptocurrency incident-intake, quote, simulated-payment, phased scan, synthetic findings report, and operations workflow.

> **SIMULATION NOTICE:** This report contains synthetic data produced by CRS. No blockchain was queried, no wallet was accessed, and no cryptocurrency was located or recovered. Addresses, balances, transactions, scores, and conclusions are fictional and must not be used for financial, legal, tax, or recovery decisions. CRS v1 is a demonstration and training simulator, not a recovery service.

## Current development status

**Phase 5 is underway.** The repository contains the approved PRD, architecture and HYBRID UI/UX specification; an initial Next.js landing page; fixed-pricing and order-lifecycle domain modules; seven scan phase definitions; a Prisma schema/migration; initial unit and browser tests; and GitHub Actions CI bootstrap.

This is not yet a complete application or production release. Authentication, role/ownership enforcement, all customer and admin journeys, simulated payment processing, the persistent background runner, deterministic findings/report generation, full seed data, Docker Compose, and the complete E2E workflow are still being implemented. No build or test results are claimed until CI reports them.

## Approved product constraints

- Simulation only: no blockchain RPC, wallet connection, private-key handling, or real recovery.
- Simulated payments only; no card form and no payment processor.
- Prices: BASIC $29, STANDARD $79, DEEP $199; MULTI uses a 1.35 multiplier.
- Default scan duration: 60 seconds; accelerated duration is configured by server environment only.
- Seven scan phases must remain visible, including in fast mode.
- Synthetic wallet identifiers visibly use the `SIM:` prefix.
- Ethereum USDT is ERC-20; TRON USDT is TRC-20. Network and asset are distinct fields.
- Customer application uses the approved light theme; operations console uses the approved dark theme.
- Eight persistence models: User, Order, Finding, OrderEvent, Notification, AuditLog, OutboxEmail and PaymentAttempt.
- State transitions must use one domain transition service and write customer OrderEvent and operations AuditLog records transactionally.
- Canonical disclaimer is required in the app, report UI, JSON report, HTML report and every outbox email. Email subjects begin with `[SIMULATION]`.

## Technology baseline

- Node.js 26.14.0
- Next.js 16.5.0 App Router
- React 19.3.1
- Prisma ORM 7.10.1 with PostgreSQL driver adapter
- TypeScript, Tailwind CSS, Vitest, Playwright and PostgreSQL
- Docker Compose is the primary local execution environment; deployment is designed for a persistent Node.js runtime, not Vercel.

See [docs/TECHNICAL_BASELINE.md](docs/TECHNICAL_BASELINE.md) for version evidence. The npm lockfile is generated and committed by the initial successful GitHub Actions run; subsequent runs use `npm ci`.

## Repository documents

- [Product requirements](docs/CRS_PRD_v1.0.md)
- [Architecture specification](docs/CRS_Architecture_v1.0.md)
- [HYBRID UI/UX specification](docs/CRS_UI_UX_Spec_v1.0.md)
- [Design tokens](docs/crs-design-tokens.json)
- [Phase 5 implementation plan](docs/PHASE5_IMPLEMENTATION_PLAN.md)
- [Engineering guardrails](AGENTS.md)
- [Runbook](RUNBOOK.md)

## Target developer setup

Requirements: Node.js 26.14.0, npm and Docker Compose.

After Docker Compose and the remaining application paths have been completed:

```bash
git clone https://github.com/Finora1312/crs.git
cd crs
cp .env.example .env
# Set AUTH_SECRET to a random secret of at least 32 bytes.
docker compose up --build
```

This is the planned clean-clone acceptance path, not yet a verified claim.

## Quality commands

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

GitHub Actions runs the available quality checks. Actual green output will be recorded here only after the workflow completes successfully.

## Local seed accounts

Demo seed accounts will be created by the seed script when the database seed milestone is implemented. Credentials are local-only and will never be production credentials.

## License

No license has been selected. Until one is added, all rights are reserved by the copyright holder.
