# CRS — Crypto Recovery Scan Simulator

CRS is a **simulation-only** web application for demonstrating a cryptocurrency incident-intake, quoting, simulated-payment, scan-processing, reporting, and operations workflow.

> **SIMULATION NOTICE:** This project produces synthetic data. It does not query any blockchain, access wallets, locate cryptocurrency, or recover funds. It is a demonstration and training simulator, not a recovery service.

## Project status

Phase 4 (HYBRID UI/UX specification) is approved. Phase 5 development has started. This repository is being initialized; it is **not yet a complete or production-ready application**. Build, database, Docker, and end-to-end verification will be reported only after they have actually run.

## Product boundaries

- Payments are simulated only. There are no card fields and no payment processor.
- Wallet identifiers and findings are synthetic and visibly marked.
- Never submit seed phrases, private keys, wallet passwords, or exchange credentials.
- Reports and email outbox messages must retain the approved simulation disclosure.
- Local demo credentials, when added, are for local use only and must never be treated as production credentials.

## Approved product rules

- Scan tiers: BASIC $29, STANDARD $79, DEEP $199.
- Multi-chain multiplier: 1.35.
- Default simulated scan duration: 60 seconds; any accelerated duration is configured through the server environment only.
- Scan flow: chain index snapshot, address derivation sweep, ledger reconciliation, cluster and heuristic matching, balance verification, recoverability scoring, report assembly.
- Customer interface: light theme. Operations console: dark theme.
- Local primary environment: Docker Compose with PostgreSQL and a persistent Node.js application process.

## Planned technology baseline

- Node.js 26 Active LTS
- Next.js 16 App Router
- Prisma ORM 7 stable with PostgreSQL driver adapter
- TypeScript, Tailwind CSS, Vitest, Playwright, Docker Compose

Exact dependency pins and the npm lockfile will be committed after resolution in a compatible build environment. The current authoring container has Node.js 22.16.0, does not have Docker, and cannot resolve the npm registry, so a clean install/build has not yet been verified here.

## Repository documents

The approved PRD, architecture, HYBRID UI/UX specification, design tokens, implementation plan, and runbook will be maintained under `docs/` and at the repository root as the project is implemented.

## Development

Development setup commands will be finalized once the application scaffold, Prisma migrations, and committed lockfile are in place. See [docs/PHASE5_IMPLEMENTATION_PLAN.md](docs/PHASE5_IMPLEMENTATION_PLAN.md) for the execution sequence and verification gates.

## License

No license has been selected yet. Until a license is added, all rights are reserved by the copyright holder.
