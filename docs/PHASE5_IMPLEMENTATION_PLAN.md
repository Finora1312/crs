# CRS Phase 5 — Development Execution Plan

**Status:** Ready to start after Phase 4 UX approval; implementation execution preflight is blocked in the current workspace  
**Date:** 7 December 2026

## Entry conditions

- PRD v1.0 approved.
- Architecture v1.0 approved, including the eight-model data design and payment-attempt tracking.
- Phase 4 HYBRID UI/UX specification approved and completed.
- Canonical disclaimer, fixed pricing, lifecycle, deterministic synthetic findings and simulation-only payment boundary remain non-negotiable.

## Implementation baseline

- Next.js 16.x App Router, Node.js runtime.
- Node.js 26.x Active LTS for local Docker and CI.
- Prisma ORM 7.x stable GA, PostgreSQL and `@prisma/adapter-pg`. Eight approved models: `User`, `Order`, `Finding`, `OrderEvent`, `Notification`, `AuditLog`, `OutboxEmail` and `PaymentAttempt`.
- TypeScript; patch chosen after compatibility install and CI.
- Tailwind CSS 3.4 unless an identified package conflict requires a documented change.
- `jose`, `bcryptjs`, Zod, Vitest, Playwright and npm.
- Docker Compose is the primary local execution environment. Do not target Vercel.

## Current execution preflight

The current workspace reports Node.js `v22.16.0`, below the Prisma 7 documentation minimum of Node.js `22.18` on the 22 line and below the selected Node.js 26 baseline. The Docker CLI is not installed, and a package-registry query timed out. Therefore no real dependency lock, Next.js build, Docker image or Compose verification has been created in this session. Do not treat the documentation package as an initialized or tested application repository. The next execution environment must provide Node.js 26 and Docker/Compose (or an equivalent verified build runner) before P5-01 is considered complete.

## Ordered build epics

| ID | Epic | Main deliverables | Verification gate |
|---|---|---|---|
| P5-01 | Repository and toolchain | Git repository skeleton, package/lock, Next app, TypeScript, lint, Vitest, Playwright, CI | Clean install, typecheck, lint, tests and build |
| P5-02 | UI shell and design system | HYBRID tokens, shared components, customer shell, admin shell, responsive navigation | Page render checks and keyboard/component tests |
| P5-03 | Auth and access control | Register/login/logout, session cookies, route and data authorization | Auth/ownership/role integration and E2E tests |
| P5-04 | Domain and database | Prisma schema/migrations, transition service, pricing service, audit/event transaction | PostgreSQL integration tests; all legal/illegal transitions |
| P5-05 | Customer case lifecycle | Dashboard, guided intake, quote, simulated payment and order tracker | Register → intake → quote → payment E2E |
| P5-06 | Background runner | Single-runner advisory lock, seven phase progression, restart recovery, idempotent finalize | Concurrency/restart/progress integration tests |
| P5-07 | Reports and messaging | Deterministic findings, report JSON, standalone HTML, notifications and email outbox | Fixed-seed, export, canonical disclaimer and subject/body tests |
| P5-08 | Admin operations | Dashboard, orders, customers, payments, events, audit, notifications, outbox and health | Admin-only E2E; illegal transitions rejected |
| P5-09 | Release hardening | Docker Compose, seeds, docs, security review, accessibility sweep and clean-clone validation | Fresh-clone compose walkthrough and actual test output |

## Required repository structure

```text
crs/
├── src/app/                 # App Router pages and API handlers
├── src/components/          # Shared UI and feature components
├── src/domain/              # State machine, pricing, phases, simulation and reports
├── src/server/              # Auth, Prisma, runner, payment, notification and admin services
├── src/lib/                 # Shared schemas, DTOs and errors
├── prisma/                  # Schema, migrations and seed
├── tests/unit/              # Fast domain tests
├── tests/integration/       # PostgreSQL-backed service tests
├── tests/e2e/               # Playwright user journeys
├── docs/                    # PRD, architecture, UX spec and runbooks
├── .github/workflows/       # CI checks
├── instrumentation.ts
├── proxy.ts
├── prisma.config.ts
├── Dockerfile
├── compose.yaml
├── .env.example
├── package.json
├── package-lock.json
├── README.md
└── RUNBOOK.md
```

## Definition of done for the complete implementation

- All routes and user journeys defined in the PRD and UX specification are implemented.
- All eight approved Prisma models, migrations and deterministic seed lifecycle are present.
- The three local seed users and seven demonstration orders are created by the seed script; transition/audit/event history is generated through the real transition service. Seed logins are `admin@crs.local` / `admin12345`, `demo@crs.local` / `demo12345` and `customer@crs.local` / `customer12345` for local use only; production deployments must not use them.
- Seed orders cover two DELIVERED cases with different tiers/wallet types, one SCANNING case, one AWAITING_PAYMENT, one CANCELLED, one FAILED and one REFUNDED. The SCANNING seed may complete as the runner operates; reset procedure is documented.
- All 13 lifecycle states and legal actor restrictions are tested.
- Customer ownership checks and admin authorization are tested on page and API boundaries.
- The in-process Node runner is protected by PostgreSQL advisory lock leadership and recovers persisted work after restart.
- Payment remains a 300 ms simulated adapter with configurable failure rate and idempotent attempts; no card form or processor integration is present.
- Default scan duration is 60 seconds; `SIM_DURATION_MS` is environment-only and may shorten local/demo runs to about 10 seconds. All seven phase boundaries and phase events remain represented in fast mode; none are skipped.
- HTML and JSON reports contain the canonical disclaimer, and every outbox email body includes it with `[SIMULATION]` in the subject.
- The UI labels every finding/value as synthetic and uses `SIM:` identifiers.
- Vitest, PostgreSQL integration tests, Playwright E2E, lint, typecheck and production build pass with recorded actual output.
- `docker compose up --build` works from a fresh clone after `.env` setup. Local development is English-only; no i18n layer is included in v1. The documented reset sequence is `docker compose down -v` followed by `docker compose up --build`; it is destructive to local database volume data and must be clearly labelled.
- README contains a verified ten-line E2E walkthrough and RUNBOOK documents runner/single-instance boundaries, reset steps and future integration points.
- GitHub Actions runs the same quality gates. No secrets or personal customer data are committed.

## GitHub publishing gate

A complete repository can be prepared locally in the project workspace. Publishing to GitHub requires the destination repository URL and an authenticated GitHub connection with explicit authorization. Until those are supplied and the push is performed, status must be described as `repository prepared locally`, not `uploaded to GitHub`.

## 2026-12-07 repository execution update

GitHub repository `Finora1312/crs` is confirmed created as an empty public repository. Initial README commit: `a784434ad181fbcc2cc31993d1e4765eb63fdad1`. The current authoring container has Node.js 22.16.0, no Docker CLI, and cannot resolve npm registry DNS. Lockfile generation, dependency installation, production build, Docker, and runtime verification are not claimed. A Node.js 26 GitHub Actions runner will be used to resolve packages and create the lockfile when the initial scaffold is pushed.

