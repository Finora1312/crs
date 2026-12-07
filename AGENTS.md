# CRS engineering guardrails

Read the approved product, architecture and HYBRID UI/UX specifications under `docs/` before implementing features.

## Product safety and honesty
- CRS is a simulation/training product only. It never queries public blockchains, connects wallets, accesses custody systems, or recovers cryptocurrency.
- Use only visibly synthetic identifiers prefixed with `SIM:`. Do not generate plausible live wallet addresses.
- Never ask for, accept, log, or store seed phrases, private keys, wallet passwords, or exchange credentials.
- No real card entry, payment gateway, Stripe SDK or processor. Payment is a 300 ms simulated authorization with configurable failure rate and generated reference.
- Mark balances, findings, recoverability scores and conclusions as synthetic. They are not real discoveries or recovery probabilities.
- Use the exact canonical disclaimer in the UI, JSON report, HTML report and every outbox email body. Email subjects start with `[SIMULATION]`.

## Domain invariants
- Pricing is fixed: BASIC 2900 cents, STANDARD 7900 cents, DEEP 19900 cents; MULTI uses a 1.35 multiplier. Keep money in integer cents or Prisma Decimal.
- Ethereum USDT uses ERC-20; TRON USDT uses TRC-20. Store asset and network separately.
- All 13 lifecycle states and the legal transition matrix are defined in the approved Architecture. Every state change must use one transition service and write OrderEvent and AuditLog in the same database transaction.
- Admin transitions require a reason and still obey the transition matrix. Customer access is always owner-scoped.
- Payment retries are idempotent and recorded in PaymentAttempt. Only paid orders can be refunded.
- Deterministic findings derive from an order seed, not current-time randomization.
- The runner is a persistent Node.js process, starts through `instrumentation.ts`, and uses a PostgreSQL advisory lock so only one instance advances scans.
- Default scan duration is 60 seconds. `SIM_DURATION_MS` is server-environment-only. Fast mode compresses phases; it must not skip phase-change events.

## Engineering
- Node.js 26, Next.js 16 App Router, Prisma 7, PostgreSQL and TypeScript.
- Prisma 7 uses the `prisma-client` generator with explicit output, `prisma.config.ts` and the PostgreSQL driver adapter.
- Use server components by default. Enforce authorization in server components and API handlers; `proxy.ts` is only a navigation convenience.
- Validate API input at boundaries. Use safe error responses; never return stack traces or secrets.
- Do not commit `.env`, tokens, production credentials, real personal data, build output or generated client output.
- English only in v1.
- Add unit, database integration and Playwright E2E coverage with each feature. Never state that tests, Docker or deployment succeeded until the command or workflow result confirms it.
