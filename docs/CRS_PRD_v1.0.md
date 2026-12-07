**Product:** Crypto Recovery Scan Simulator (CRS)  
**Document:** Product Requirements Document (PRD)  
**Version:** 1.0  
**Date:** 7 December 2026  
**Status:** Draft for product approval  
**Owner:** Product / Engineering  
**Phase:** 2 — Product Specification

**Contents**

- Document control
- Executive summary
- Product principles and trust boundary
- Personas, actors, and permissions
- Scope and priorities
- Information architecture and pages
- Core user journeys
- Functional requirements
- Business rules and state machine
- Data requirements
- API requirements
- Non-functional requirements
- Technology and deployment requirements
- Testing and release acceptance
- Risks and mitigations
- Decision log and open items
- Phase 2 exit criteria
- Source basis and external technical references

---

# Document control

| Item | Value |
|---|---|
| Product priority | Portfolio/demo, sales demo, internal training, teaching |
| Release scope | Single-tenant CRS v1, English only |
| Primary deployment | Docker Compose: PostgreSQL + long-running Node.js application |
| Secondary deployment | VPS using the same Docker image; documented Railway service deployment |
| Excluded deployment | Vercel/serverless in v1 |
| Payment model | Simulation only; no payment processor or card data |
| Data model baseline | Seven explicitly specified entities; see open issue D-01 |
| Technology baseline | Next.js 16.x Active LTS, Prisma ORM 7.x GA, Node.js 24.x LTS; exact patches pinned after compatibility verification |

## Change control

This PRD is the requirements baseline for v1. Changes to lifecycle rules, pricing, security boundaries, report semantics, data model, or deployment model must be recorded in a decision log and reflected in acceptance tests. Cosmetic changes may be handled in the design phase without changing this baseline.

# Executive summary

CRS is a web-based simulator of a cryptocurrency recovery case-management operation. It demonstrates the operational journey from customer registration and incident intake through validation, quotation, simulated payment, phased investigation, synthetic findings, report delivery, notifications, and administrative intervention.

CRS does **not** recover cryptocurrency, query public blockchains, access wallets, derive keys, or provide real recoverability assessments. All findings, balances, identifiers, scores, and report conclusions are synthetic and generated deterministically from an order seed.

The product is intended to feel like a complete operated software product, not a static prototype. It therefore includes a fully functioning customer application, a fully functioning operations console, a persistent background runner, durable event and audit histories, seeded lifecycle examples, automated tests, Docker deployment, and operational documentation.

## Product vision

Demonstrate how a professionally operated cryptocurrency investigation case workflow could function, while keeping every simulated result unmistakably synthetic.

## Priority audiences

1. Portfolio reviewers, technical interviewers, and software employers.
2. Prospective customers and stakeholders evaluating a case-management workflow.
3. Operations staff using the application as an internal training sandbox.
4. Educators demonstrating workflow, state machines, auditability, and deterministic simulation.

There is no separate teaching-mode branch in v1. The event timeline, audit history, synthetic report, and admin actions provide the educational value in the normal product experience.

## Business objectives

- Present a credible, independently explorable full-stack portfolio product.
- Demonstrate a complete customer journey and an operationally meaningful admin console.
- Demonstrate reliable state transitions, persistent background processing, event history, and auditability.
- Provide reproducible, seeded scenarios covering the full order lifecycle.
- Make the simulation boundary visible and immutable across every customer-facing output.

## Success measures

| Objective | v1 success measure |
|---|---|
| Portfolio quality | A new reviewer can register or use a seeded customer account and complete the supported journey without developer intervention. |
| Sales demonstration | A visitor can inspect the landing page, intake, quote, simulated authorization, live scan, report, and admin operations. |
| Operational realism | Every business state transition has a customer event and an ops audit record; phase changes are traceable. |
| Reproducibility | Identical simulation seeds and inputs produce identical finding values and identifiers. |
| Seed quality | A clean seed produces seven orders spanning the specified lifecycle states, with histories created through application services. |
| Trust | The immutable disclaimer is present in UI, JSON, HTML downloads, and every outbox email body. |
| Release quality | Automated suites pass; clean Docker Compose startup and the defined end-to-end walkthrough are verified before release. |

# Product principles and trust boundary

## Simulation-only boundary

CRS v1 must never:

- Query Bitcoin, Ethereum, Solana, TRON, or another blockchain.
- Connect to a wallet, exchange, RPC endpoint, indexer, or key-management system.
- Request, accept, store, derive, or transmit seed phrases, private keys, wallet passwords, exchange credentials, or recovery codes.
- Process real card details, bank details, cryptocurrency transfers, or real payment authorization.
- Claim that an asset has been found, recovered, verified on-chain, or made recoverable.

The incident type may describe a lost seed phrase or private key, but the form must not ask the customer to provide the secret itself. The optional address field is for a public identifier only.

## Immutable honesty layer

The disclaimer is a fixed application constant. It is not controlled by an environment variable, feature flag, tenant setting, administrator setting, or runtime configuration. No role may remove or suppress it.

**Required canonical disclaimer:**

> SIMULATION NOTICE: This report contains synthetic data produced by CRS. No blockchain was queried, no wallet was accessed, and no cryptocurrency was located or recovered. Addresses, balances, transactions, scores, and conclusions are fictional and must not be used for financial, legal, tax, or recovery decisions. CRS v1 is a demonstration and training simulator, not a recovery service.

The canonical text must be rendered in all of the following places:

1. Prominent simulation notice on the landing page and intake consent flow.
2. Persistent highlighted banner on the customer report page.
3. `disclaimer` field in every report JSON object.
4. Highlighted box in every generated standalone HTML report.
5. Every outbox email body, including failure and delivery messages.
6. The downloaded-report experience must never omit the HTML disclaimer box.

Every outbox email subject begins with the literal prefix `[SIMULATION]`.

## Synthetic identifiers

The original specification requests format-plausible chain addresses. A random EVM-style address can be syntactically valid and could coincide with a real public identifier. The recommended v1 rule is therefore to use an unmistakable synthetic namespace, for example `SIM:ETH:0x...` or `SIM:BTC:bc1q...`, while retaining chain-specific visual cues. The full displayed and copied identifier must remain visibly synthetic and must not be accepted as a real network destination. The exact namespace is recorded as decision D-02 for approval before implementation.

## Determinism

- All finding generation uses a deterministic pseudo-random generator initialized from the order seed.
- The same seed, tier, and wallet type must generate the same findings, balances, finding statuses, and synthetic identifiers.
- Finding last-activity dates are calculated relative to a stable order timestamp, not the current wall clock.
- Report `generatedAt` is the actual report-creation timestamp; it is metadata and is not part of the deterministic finding contract.

## Operational completeness

A feature is not complete merely because a page exists. Customer operations, API enforcement, database persistence, event history, audit history, and tests must be implemented together.

# Personas, actors, and permissions

CRS has three operational actors. A visitor is an unauthenticated access state, not a fourth persisted role.

## Actors

**Customer** — registers, signs in, submits an authorized simulation case, reviews the quote, requests simulated payment authorization, follows progress, views and downloads the report, reads notifications, and cancels eligible cases before scanning begins.

**Admin / Operations** — views all orders, customers, findings, metrics, events, and audit history; performs legal state transitions with a mandatory reason; inspects outbox messages and system-level operational information.

**System** — executes validation and quotation steps, payment-side effects after successful simulation authorization, scan progression, report generation, notifications, and other automated transitions. System activity is attributed to the `SYSTEM` actor role.

## Permission matrix

| Capability | Visitor | Customer | Admin | System |
|---|---:|---:|---:|---:|
| View landing page and simulation notice | Yes | Yes | Yes | N/A |
| Register / log in | Yes | No | No | No |
| View own orders | No | Yes | Yes | Internal |
| Create order | No | Yes | No | Internal pipeline |
| Pay simulated quote | No | Own eligible order | No | Payment adapter |
| Cancel before scanning starts | No | Own eligible order | Any legal order transition | Legal automated transition only |
| View own report / download HTML | No | Own delivered order | Any order | Generate / store |
| View all orders and customer data | No | No | Yes | Internal |
| Force legal state transition | No | No | Yes, reason required | Only defined automated transitions |
| View system-wide audit / outbox | No | No | Yes | Write records |
| Read or write another customer's data | No | No | Yes, for operations | Internal scoped access |

All access control is enforced on the server and in every API handler. UI hiding is not authorization.

## Seed accounts

Local development seed credentials are fixed as requested:

- `admin@crs.local` / `admin12345`
- `demo@crs.local` / `demo12345`
- `customer@crs.local` / `customer12345`

The `demo` account has 100 credits as specified; credits are not used in v1 payment logic. Known default credentials are local/demo-only. A production deployment must refuse to start with the seeded admin password or require a secure deployment-time override and first-login credential rotation. The public deployment must not expose the known local default admin credential.

# Scope and priorities

## Must have — v1 release scope

- Public landing page with clear simulation positioning.
- Registration, login, logout, signed session cookie, and protected routes.
- Customer dashboard, order list, order detail, progress tracker, event timeline, and notifications.
- Complete case intake with explicit simulation consent.
- Fixed tier pricing and multi-chain multiplier.
- Simulated payment adapter with 300 ms authorization delay, configurable failure rate, and generated reference; no card fields or payment processor.
- PostgreSQL persistence and Prisma migrations.
- Thirteen-state order lifecycle with one transition service enforcing legal transitions.
- Persistent Node.js runner started through Next.js instrumentation.
- Seven-phase scan with 60-second default duration and environment-only fast mode.
- Deterministic findings engine and synthetic report builder.
- JSON report, report page, standalone HTML download, and immutable disclaimers.
- In-app notifications and outbox email records with `[SIMULATION]` subject prefix and mandatory disclaimer.
- Full admin dashboard, order detail, legal transition controls, metrics, event history, and audit history.
- Seven seeded lifecycle orders across the demo and second customer accounts.
- Unit, integration, and end-to-end tests; Dockerfile, Compose, `.env.example`, README, and RUNBOOK.

## Should have — include when it does not threaten core delivery

- Admin outbox viewer with subject, recipient, body, status, timestamps, and order association.
- System-wide audit log page with filtering.
- Search and status filters on the admin orders table.
- Clear inspection of simulated payment references and failed authorization attempts.
- Seed reset command and repeatable presentation setup.
- Basic health/readiness endpoint and structured runner logs.

## Out of scope — v1

- Real blockchain or wallet integrations.
- Real crypto recovery or key derivation.
- Real payment processors, card capture, bank transfers, or cryptocurrency payments.
- Real email delivery provider integration.
- Stripe implementation or code stub; Stripe is documented only as a possible future integration in the runbook.
- Distributed queue, Redis, BullMQ, or multi-instance runner.
- Vercel/serverless deployment.
- Multi-tenancy, white-label tenant management, subscription billing, or SaaS entitlements.
- Internationalization; English only.
- A separate teaching-mode branch.
- Production customer acquisition, real recovery service operations, or claims of recovery efficacy.

# Information architecture and pages

## Public pages

- `/` — product explanation, lifecycle overview, visible simulation notice, calls to action.
- `/login` — shared authentication form in login mode.
- `/register` — shared authentication form in registration mode.

## Customer pages

- `/dashboard` — own orders, progress, tier, simulated amount found, and recent notifications.
- `/orders/new` — intake and consent form.
- `/orders/[id]` — order tracker, quote/payment action, progress, findings when available, and customer event timeline.
- `/orders/[id]/report` — delivered report, mandatory disclaimer, summary cards, methodology, per-chain breakdown, findings, and download action.

## Admin pages

- `/admin` — aggregate metrics, order table, customer identity, status, progress, quote, simulated value, and management links.
- `/admin/orders/[id]` — customer/order detail, findings, event timeline, audit trail, and state-transition controls.
- `/admin/audit` — system-wide recent audit history.
- `/admin/outbox` — recommended ops view of email outbox records; included in the v1 acceptance target if the outbox is persisted.

## Shared interface requirements

- Persistent top navigation with CRS identity and contextual links.
- Clear role-specific navigation; admin link is visible only to authorized admins.
- Status badges for all lifecycle states, with scanning visually distinct.
- Responsive layouts for mobile, tablet, and desktop.
- Loading, empty, validation, success, and error states on all interactive pages.
- Dates and monetary values formatted consistently; money shown as USD and explicitly simulated.
- No UI control for changing scan speed; `SIM_DURATION_MS` is environment-only.

# Core user journeys

## Customer happy path

1. Visitor opens the landing page and sees the simulation notice.
2. Visitor registers or logs in.
3. Customer opens New Scan and completes the intake form.
4. Customer confirms the simulation/authorization consent checkbox.
5. Server validates the request, creates the order, calculates the quote, and moves the order to `AWAITING_PAYMENT`.
6. Customer reviews the quote and requests simulated authorization.
7. Payment adapter waits approximately 300 ms. On success it records a generated reference, marks the order paid, and queues it.
8. The background runner starts the scan and advances through all seven phases.
9. The customer watches progress and phase events through polling.
10. The system generates findings and the report, moves the order through `ANALYZING`, `REPORT_READY`, and `DELIVERED`, and creates notifications/outbox messages.
11. Customer opens the report and downloads the standalone HTML version.

## Payment failure and retry

- A failed authorization returns HTTP 402 with a safe error message.
- The order remains `AWAITING_PAYMENT` and can be retried while the quote remains valid.
- Failed attempts must not create a paid timestamp, payment reference, or queued order.
- The error response must not expose internal stack traces or configuration.

## Quote expiry

- Each quote expires 30 minutes after creation.
- Payment authorization after expiry is rejected with HTTP 409.
- An expired quote cannot be silently reused or paid.
- The customer receives an actionable message; quote regeneration is not defined in v1 unless explicitly added to the PRD.

## Cancellation

- Customers may cancel their own orders only before scanning begins, subject to legal transitions.
- Customer cancellation is available in pre-scan states, including `QUEUED` while the runner has not yet started scanning.
- Once `SCANNING` begins, the customer cancellation control is unavailable.
- Operations may use a legal admin transition, including cancellation from `SCANNING`, with a mandatory reason.

## Admin intervention

- Admin opens an order and sees the current status, customer information, findings, customer-visible events, and ops-only audit history.
- The UI displays only legal successor states for the current state; the server remains authoritative.
- Admin enters a non-empty reason and confirms the transition.
- Successful transition updates the order and writes the corresponding event and audit record atomically.
- Illegal transitions return HTTP 409 and persist nothing.

# Functional requirements

## Authentication and authorization

| ID | Requirement | Acceptance criteria |
|---|---|---|
| AUTH-01 | Register with email, name, and password. | Valid input creates one customer account; duplicate email is rejected; password is hashed. |
| AUTH-02 | Log in and issue a signed session cookie. | Correct credentials succeed; incorrect credentials return 401; token is stored in an HTTP-only cookie. |
| AUTH-03 | Log out. | Session cookie is cleared and protected routes reject subsequent requests. |
| AUTH-04 | Read current identity. | `/api/me` returns current user and unread notification count without exposing password hash. |
| AUTH-05 | Protect customer and admin resources. | Customers can access only their own orders; only admins can access `/admin` and admin APIs. |
| AUTH-06 | Secure session configuration. | Cookie flags, secret validation, expiration, and production configuration are tested. |

## Intake and order management

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ORD-01 | Create a recovery simulation order. | Valid intake creates a new public ID and unique seed; response includes quote and `AWAITING_PAYMENT`. |
| ORD-02 | Validate mandatory intake fields. | Subject name, contact email, wallet type, incident type, and consent are validated server-side; consent must be literally `true`. |
| ORD-03 | Accept optional public address, incident date, and notes. | Fields are validated and length-limited; form explicitly warns not to enter private keys, seed phrases, passwords, or recovery codes. |
| ORD-04 | List customer orders. | Only the authenticated user's orders are returned, newest first. |
| ORD-05 | Read order detail. | Owner or admin can read order; another customer receives 403; missing order returns 404. |
| ORD-06 | Cancel an eligible order. | Customer can cancel only before scan start; illegal state returns 409. |
| ORD-07 | Expose progress and events. | Order detail returns persisted progress, current phase, findings when available, and ordered event history. |

## Pricing and simulated payments

| ID | Requirement | Acceptance criteria |
|---|---|---|
| PAY-01 | Apply fixed tier pricing. | BASIC = $29, STANDARD = $79, DEEP = $199 before multiplier. |
| PAY-02 | Apply multi-chain multiplier. | `MULTI` wallet quote = tier base × 1.35, rounded to cents. |
| PAY-03 | Expire quote. | Expiry is exactly 30 minutes after quote creation; expired payment is rejected. |
| PAY-04 | Simulate authorization. | Adapter waits 300 ms by default, applies configured failure rate, and returns generated reference on success. |
| PAY-05 | Persist successful payment. | One successful authorization stores reference and `paidAt`, transitions to `PAID`, then `QUEUED`. |
| PAY-06 | Handle failure. | Failed authorization returns 402 and leaves order unpaid and retryable. |
| PAY-07 | Prevent duplicate authorization effects. | Concurrent requests cannot create duplicate paid transitions or multiple effective payment references. |
| PAY-08 | Avoid real financial processing. | No card fields, processor SDK, processor credentials, payment webhooks, or external payment calls exist in v1. |

## Background runner and scan simulation

| ID | Requirement | Acceptance criteria |
|---|---|---|
| SIM-01 | Start runner through instrumentation. | Runner starts once per application process in the Node.js runtime and does not duplicate on development hot reload. |
| SIM-02 | Process eligible orders. | Runner queries `QUEUED`, `SCANNING`, and `ANALYZING` orders and advances them safely. |
| SIM-03 | Default scan duration. | Default `SIM_DURATION_MS` is 60,000 ms. |
| SIM-04 | Environment-only fast mode. | Setting `SIM_DURATION_MS=10000` compresses the same seven phases; no customer-facing speed control exists. |
| SIM-05 | Advance progress from elapsed time. | Progress is monotonic, clamped to 0–100, and derived from persisted start time and configured duration. |
| SIM-06 | Record phase changes. | All seven phase boundaries are emitted in order, even if a delayed tick crosses more than one boundary. |
| SIM-07 | Enter analysis. | At 96% progress, legal transition from `SCANNING` to `ANALYZING` is recorded. |
| SIM-08 | Finalize once. | Findings and report are persisted idempotently; repeated ticks/restarts cannot create duplicate final deliveries. |
| SIM-09 | Recover after restart. | Runner resumes eligible persisted orders based on stored timestamps and current status. |
| SIM-10 | Isolate failures. | One order-processing error is logged and does not stop future runner ticks or other orders. |

## Findings engine and report generation

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FIND-01 | Generate tier-based finding counts. | BASIC: 2–4; STANDARD: 4–7; DEEP: 7–11. |
| FIND-02 | Generate chain pools from wallet type. | BTC → BTC; ETH → ETH with double-weighted USDT_TRC20; SOL → SOL; MULTI → BTC, ETH, SOL, USDT_TRC20. |
| FIND-03 | Generate synthetic balances. | BTC 0.004–0.75; ETH 0.05–4.5; SOL 0.5–120; USDT_TRC20 50–9,000. |
| FIND-04 | Calculate simulated USD values. | Reference prices: BTC $64,000; ETH $3,100; SOL $150; USDT $1, with ±5% deterministic jitter. |
| FIND-05 | Generate scores and statuses. | Score 70–98 = VERIFIED; 35–69 = CANDIDATE; 18–34 = UNRECOVERABLE. |
| FIND-06 | Generate finding metadata. | Each finding has a synthetic identifier, transaction count (1–340), stable last-activity date, notes, chain, balances, USD value, score, status, and `isSynthetic=true`. |
| FIND-07 | Guarantee deterministic findings. | Same seed, tier, and wallet type yield identical finding set and total simulated USD. Different seeds normally yield different identifiers/findings. |
| FIND-08 | Store report JSON. | Report includes public ID, tier, wallet type, incident type, generated time, methodology, summary, per-chain breakdown, findings, next steps, schema version, and mandatory disclaimer. |
| FIND-09 | Render standalone HTML. | Download is a self-contained HTML file with inline styles, full report content, and highlighted immutable disclaimer. |

## Customer report and notifications

| ID | Requirement | Acceptance criteria |
|---|---|---|
| REP-01 | View delivered report. | Only owner or admin can view; report unavailable before ready returns 409. |
| REP-02 | Display report summary. | Show finding count, total simulated value, verified value, candidate count, methodology, chain breakdown, and finding detail. |
| REP-03 | Download report. | Endpoint returns HTML attachment with correct content type and attachment filename. |
| REP-04 | Enforce disclaimer. | JSON field, report page, HTML box, and email body all contain canonical immutable disclaimer. |
| NOT-01 | Create in-app notifications. | Report-ready, delivered, and failed lifecycle outcomes create appropriate notifications. |
| NOT-02 | List notifications. | Current user receives up to 50 recent notifications. |
| NOT-03 | Mark notification read. | User may mark only their own notification read. |
| NOT-04 | Write email outbox. | Corresponding messages are stored as outbox rows; subject begins `[SIMULATION]`; body includes disclaimer. |
| NOT-05 | Keep email simulated. | No live provider sends mail in v1; outbox remains inspectable and records pending status. |

## Admin and operations console

| ID | Requirement | Acceptance criteria |
|---|---|---|
| OPS-01 | Admin order overview. | Admin sees up to 200 recent orders with customer identity, status, progress, quote, and simulated value. |
| OPS-02 | Admin metrics. | Show order count, delivered count, status counts, simulated gross paid value, refunded value/net value, and average paid-to-delivery time. |
| OPS-03 | Admin order detail. | Show customer, order data, findings, complete event history, and audit entries. |
| OPS-04 | Legal manual transition. | Admin selects a legal successor, supplies a non-empty reason, and submits. |
| OPS-05 | Reject illegal transition. | API returns 409 and does not change order, event, or audit rows. |
| OPS-06 | System-wide audit. | Admin can inspect recent system audit events; customer cannot access this data. |
| OPS-07 | Outbox inspection. | Admin can inspect generated messages without sending them or removing disclaimer content. |
| OPS-08 | Preserve auditability. | Admin actions record actor ID, ADMIN role, action, target, metadata, timestamp, and reason. |

## Seed and demo environment

| ID | Requirement | Acceptance criteria |
|---|---|---|
| DEMO-01 | Seed three accounts. | Admin, demo customer, and second customer exist with exact local seed credentials. |
| DEMO-02 | Seed seven orders. | Two DELIVERED, one SCANNING, one AWAITING_PAYMENT, one CANCELLED, one FAILED, and one REFUNDED. |
| DEMO-03 | Use both customer accounts. | Seven orders are owned by the demo and second customer; admin sees multiple customer emails. |
| DEMO-04 | Generate real history. | Seed uses application transition/services to create events and audit history; it does not hand-insert timeline rows. |
| DEMO-05 | Seed delivered reports. | Delivered cases contain findings and report JSON across different tiers and wallet types. |
| DEMO-06 | Seed live scan. | Scanning order has a realistic start time, phase, progress, and history, and continues through the normal runner. |
| DEMO-07 | Reset deterministically. | Documented reset command rebuilds a known demo dataset on a clean local database. |

# Business rules and state machine

## Order lifecycle states

The thirteen statuses are:

`SUBMITTED`, `VALIDATED`, `QUOTED`, `AWAITING_PAYMENT`, `PAID`, `QUEUED`, `SCANNING`, `ANALYZING`, `REPORT_READY`, `DELIVERED`, `CANCELLED`, `FAILED`, and `REFUNDED`.

## Legal transition matrix

| Current state | Legal next states |
|---|---|
| SUBMITTED | VALIDATED, CANCELLED, FAILED |
| VALIDATED | QUOTED, CANCELLED, FAILED |
| QUOTED | AWAITING_PAYMENT, CANCELLED |
| AWAITING_PAYMENT | PAID, CANCELLED, FAILED |
| PAID | QUEUED, REFUNDED |
| QUEUED | SCANNING, CANCELLED, FAILED |
| SCANNING | ANALYZING, CANCELLED, FAILED |
| ANALYZING | REPORT_READY, FAILED |
| REPORT_READY | DELIVERED, FAILED |
| DELIVERED | REFUNDED |
| FAILED | REFUNDED |
| CANCELLED | None — terminal |
| REFUNDED | None — terminal |

Every state change must pass through one transition service. The service checks the legal transition graph, actor permissions, and state-specific invariants; updates the order; writes one customer-facing `OrderEvent`; and writes the corresponding `AuditLog` entry in the same database transaction.

## Actor restrictions

- Customers may cancel only their own orders before scanning begins.
- Admin transitions require a reason and may target only legal successor states.
- Refund transitions (`PAID → REFUNDED`, `DELIVERED → REFUNDED`, `FAILED → REFUNDED`) are admin-only.
- System transitions are limited to defined automated lifecycle actions; the system cannot issue refunds.
- The API, not the UI, is the source of truth for transition legality and actor permission.

## Transition side effects

- `REPORT_READY`: create report-ready in-app notification and outbox email.
- `DELIVERED`: set delivery timestamp; create delivered notification and outbox email.
- `FAILED`: create failure notification and outbox email containing a safe reason.
- Successful simulated payment: store payment reference and timestamp, then move through `PAID` to `QUEUED`.
- Every status transition: customer event + operations audit record, transactionally.
- Every phase change and report-finalization mutation: customer timeline event and corresponding SYSTEM audit record to preserve operational traceability.

## Quote and pricing rules

| Tier | Base price |
|---|---:|
| BASIC | $29.00 |
| STANDARD | $79.00 |
| DEEP | $199.00 |

- Non-MULTI wallet types use the base price.
- MULTI wallet type uses base price × 1.35.
- Monetary arithmetic uses integer cents or a decimal database type, never binary floating-point for stored money.
- STANDARD + MULTI = $106.65.
- Quote expiry = creation time + exactly 30 minutes.
- Currency is USD in v1.

## Scan phases and timing

| Phase | Progress interval |
|---|---:|
| Chain index snapshot | 0–10% |
| Address derivation sweep | 10–32% |
| Ledger reconciliation | 32–52% |
| Cluster and heuristic matching | 52–72% |
| Balance verification | 72–86% |
| Recoverability scoring | 86–96% |
| Report assembly | 96–100% |

The default duration is 60,000 ms. `SIM_DURATION_MS=10000` is the presentation/test fast mode. It is environment-only and compresses all phases rather than skipping any. `SIM_TICK_MS` defaults to 1,000 ms. Progress derives from elapsed time and is monotonic. If a tick crosses multiple phase boundaries, all intervening phase events are emitted in order.

## Refund and revenue semantics

All money remains simulated. A refund is an administrative lifecycle action, not a payment-processor refund. Metrics must say **simulated**. Gross simulated paid value is the sum of successful simulated payment amounts; refunded simulated value is reported separately; net simulated value is gross less refunded. Average turnaround is calculated from `paidAt` to delivery timestamp for delivered cases and is labeled as a simulated operational metric.

# Data requirements

## Canonical entities defined by the source specification

| Entity | Purpose | Key requirements |
|---|---|---|
| User | Account and role | Unique email, name, password hash, CUSTOMER/ADMIN role, credits, created timestamp. |
| Order | Core case | Public ID, owner, status, tier, intake fields, quote, payment reference, seed, progress, phase, timestamps, simulated totals, count, error, report JSON. |
| Finding | Synthetic result | Order, chain, synthetic identifier, native balance, simulated USD value, transaction count, last activity, score, status, notes, `isSynthetic=true`. |
| OrderEvent | Customer-visible history | Order, STATUS/PHASE type, message, optional JSON payload, timestamp. |
| Notification | Customer notification | User, optional order, channel, title, body, read timestamp, created timestamp. |
| AuditLog | Ops/system audit | Optional actor ID, actor role, action, target type/ID, metadata, timestamp. |
| OutboxEmail | Simulated email record | To, subject, body, PENDING status, optional sent timestamp, created timestamp. |

**Specification discrepancy D-01:** The source says there are eight tables but explicitly describes seven entities. This PRD defines those seven. No eighth table is invented; Phase 3 must decide whether a separate payment-attempt or other operational entity is necessary. The current order fields and transactional transition rules may be sufficient for the first implementation.

## Enums

- `Role`: `CUSTOMER`, `ADMIN`.
- `Tier`: `BASIC`, `STANDARD`, `DEEP`.
- `WalletType`: `BTC`, `ETH`, `SOL`, `MULTI`.
- `Chain`: `BTC`, `ETH`, `SOL`, `USDT_TRC20`.
- `FindingStatus`: `CANDIDATE`, `VERIFIED`, `UNRECOVERABLE`.
- `OrderStatus`: the thirteen lifecycle states listed in Section 8.1.
- `OrderEventType`: `STATUS`, `PHASE`.

## Data integrity

- Public order IDs are unique and human-readable.
- Order seed is unique per order and immutable after creation.
- Money is stored as decimal/integer-cent values.
- Finding rows are owned by one order and deleted with that order where deletion is permitted.
- Order transitions and associated event/audit records are atomic.
- Customer list/detail/report access is scoped to the authenticated user.
- Index orders by status and user ID; findings by order ID; notifications by user; audit records by target ID and timestamp.
- Reports must be versioned to support later schema evolution.

## Retention and deletion

The source does not define a retention period, customer deletion workflow, or backup retention schedule. This is an unresolved production-policy requirement (D-04). Until approved, v1 must not claim a formal retention guarantee. Local demo reset may delete and rebuild the entire local dataset; production retention behavior must be documented before a public production deployment.

# API requirements

All API routes return consistent JSON error shapes and enforce authorization server-side. Malformed JSON is handled safely.

## Authentication

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create customer account and session |
| POST | `/api/auth/login` | Public | Authenticate and issue session |
| POST | `/api/auth/logout` | Authenticated | Clear session |
| GET | `/api/me` | Authenticated | Current user and unread count |

## Customer orders and reports

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/orders` | Customer | List own orders |
| POST | `/api/orders` | Customer | Validate intake, create order, quote, and await payment |
| GET | `/api/orders/:id` | Owner or admin | Order detail, findings, events |
| POST | `/api/orders/:id/pay` | Owner | Simulate authorization and queue order |
| POST | `/api/orders/:id/cancel` | Owner, eligible state | Cancel before scan starts |
| GET | `/api/orders/:id/report` | Owner or admin | Report JSON when ready |
| GET | `/api/orders/:id/report/download` | Owner or admin | Standalone HTML attachment |

## Notifications

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/notifications` | Customer | List own recent notifications |
| POST | `/api/notifications/:id/read` | Owner | Mark own notification read |

## Administration

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/admin/orders` | Admin | List orders, optional status filter |
| GET | `/api/admin/orders/:id` | Admin | Full order/customer/events/audit detail |
| POST | `/api/admin/orders/:id/transition` | Admin | Force a legal transition with reason |
| GET | `/api/admin/metrics` | Admin | Counts, simulated revenue, average turnaround |
| GET | `/api/admin/audit` | Admin | Recent system-wide audit records |
| GET | `/api/admin/outbox` | Admin | Recommended API for outbox viewer |

## Standard error semantics

| HTTP status | Meaning |
|---|---|
| 400 | Validation error or malformed request |
| 401 | Missing or invalid session / bad credentials |
| 402 | Simulated authorization failure |
| 403 | Authenticated but not permitted / order ownership failure |
| 404 | Resource not found |
| 409 | Illegal transition, expired quote, or report not ready |
| 500 | Unexpected internal error with safe client message and server-side detail logging |

# Non-functional requirements

## Security and privacy

- Passwords are hashed with a suitable password hashing algorithm and work factor; hashes never appear in API responses or logs.
- Session cookies are HTTP-only, secure in production, and use an appropriate SameSite policy.
- Authentication secret must be provided outside source control and must meet a minimum 32-byte requirement.
- Sensitive endpoints use rate limiting and request validation.
- State-changing requests have appropriate CSRF protection.
- Every API route performs role and ownership checks server-side.
- Logs must not contain passwords, tokens, private keys, seed phrases, or other credentials.
- The UI explicitly says not to enter wallet secrets. Known credential-like patterns may be rejected where practical, but the product must not claim perfect secret detection.
- Production startup must reject unsafe default credentials and missing secrets.
- No external blockchain, wallet, processor, or email-provider calls are permitted in v1.

## Reliability and concurrency

- Only one runner instance may process a given application deployment in v1.
- Runner start is idempotent within a process.
- Order advancement, payment success, report finalization, and delivery side effects are idempotent.
- Database transactions protect order state and associated event/audit changes.
- Concurrent requests cannot make illegal or duplicate effective transitions.
- Application restart does not lose elapsed scan progress because progress derives from persisted timestamps.
- One failed order does not stop the runner.

## Performance targets

These are proposed engineering targets, to be measured in Phase 6 rather than claimed in advance:

- Ordinary application API responses: p95 under 500 ms in the local Compose environment, excluding the deliberate 300 ms payment simulation and report-generation work.
- Dashboard and admin tables return bounded result sets; no unbounded order query.
- Order tracker polls approximately every 1.5 seconds while the order is non-terminal and stops on terminal status.
- Runner tick defaults to 1 second and processes a bounded batch (up to 50 eligible orders per tick, subject to safe query/locking design).

## Availability and operations

- v1 is a single-instance application with no high-availability SLA.
- Structured application and runner logs are available through container logs.
- Health/readiness status covers application and database connectivity.
- Database backup and restore instructions are included in the runbook.
- Before horizontal scaling, runner processing must be migrated to a distributed queue or protected by a single-runner lease/lock.

## Accessibility and usability

- English only in v1.
- Responsive behavior for mobile, tablet, and desktop.
- Target WCAG 2.2 AA for core journeys.
- Keyboard-operable forms, controls, tables, dialogs, and navigation.
- Status must not be communicated by color alone.
- Visible focus, meaningful labels, field-level errors, and accessible progress announcements.
- Tables and audit timelines remain readable at narrow widths.

## Browser support

Support current stable versions of major evergreen browsers at implementation/release time. Exact browser test matrix is finalized in Phase 6.

# Technology and deployment requirements

## Approved direction

| Layer | v1 direction |
|---|---|
| Framework | Next.js 16.x, App Router, Node.js runtime |
| Database | PostgreSQL |
| ORM | Prisma ORM 7.x GA |
| Runtime | Node.js 24.x LTS baseline; verify framework/ORM compatibility in CI |
| Language | TypeScript; use a Prisma-compatible supported release and pin exact patch |
| Styling | Tailwind CSS, retaining the existing design direction |
| Authentication | `jose` signed sessions in HTTP-only cookies; `bcryptjs` password hashing, subject to dependency security review |
| Validation | Zod, subject to compatible supported release selection |
| Tests | Vitest for unit/integration suites; browser-level E2E tooling selected in Phase 3 |
| Local infrastructure | Docker Compose with PostgreSQL and application container |
| Lockfile | Commit one package-manager lockfile; npm/package-lock is the default unless Phase 3 selects another |

Next.js 16 is Active LTS under the official support policy. Prisma ORM 7 is the supported GA line as of the PRD date; Prisma ORM 8 remains a release candidate and is not selected for v1. Node.js 24 is a supported LTS line. Exact patch versions and compatibility are pinned only after the implementation dependency audit and green CI verification.

## Local environment

- One command starts PostgreSQL and the long-running application.
- PostgreSQL uses a persistent named volume.
- Application container runs migrations/approved initialization and starts the Node.js server.
- `instrumentation.ts` starts the in-process runner in the Node.js runtime.
- Clean-volume initialization is tested before handover.

## Environment variables

| Variable | Purpose | Requirement |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection | Required |
| `AUTH_SECRET` | Session signing | Required; minimum 32 bytes |
| `APP_URL` | Absolute application links | Required for deployed environments |
| `SIM_DURATION_MS` | Scan duration | Default 60000; 10000 for fast mode |
| `SIM_TICK_MS` | Runner cadence | Default 1000 |
| `PAYMENT_FAIL_RATE` | Simulated authorization failure rate | Range 0–1; default should be 0 for predictable demos unless intentionally configured |
| `EMAIL_MODE` | Outbox/console behavior | No real delivery mode in v1 |
| `NODE_ENV` | Runtime environment | Standard Node environment |

The canonical disclaimer is not an environment variable and cannot be configured.

## Deployment targets

- **Primary:** Docker Compose local.
- **Secondary:** VPS running the same Docker image and Compose topology.
- **Railway:** documented mapping to separate app and PostgreSQL services using the same Docker image; do not imply Railway natively runs the original Compose file unchanged.
- **Vercel:** explicitly excluded because the persistent in-process runner requires a long-running Node process.

## Future integration points

The runbook may document future replacement points for a payment processor, real email provider, blockchain indexer, or distributed queue. No Stripe stub, provider SDK, external chain connector, or dormant integration code is included in v1.

# Testing and release acceptance

## Automated test suites

**State machine tests**
- All legal transitions accepted.
- Illegal jumps rejected, including `SUBMITTED → DELIVERED` and `DELIVERED → SCANNING`.
- Terminal states have no successors.
- Role restrictions and refund restrictions enforced.

**Pricing tests**
- BASIC BTC = $29.00.
- STANDARD BTC = $79.00.
- DEEP BTC = $199.00.
- STANDARD MULTI = $106.65.
- Quote expiry is exactly 30 minutes after the supplied creation timestamp.
- Currency rounding uses decimal/integer-cent behavior.

**Simulation tests**
- Same seed yields identical findings and total USD.
- Different seeds yield different synthetic identifiers in the test fixtures.
- Each chain's synthetic identifier follows the approved simulation namespace pattern.
- Value bounds, finding count ranges, score/status rules, and `isSynthetic=true` are enforced.
- Findings' last-activity dates are stable relative to order creation time.

**Integration tests**
- Auth, owner isolation, admin protection, intake, quote, payment success/failure, quote expiry, cancellation, report access, notification ownership, audit creation, and admin transition endpoints.
- Transaction rollback leaves no partial order/event/audit state after failed transition.
- Concurrent payment and transition requests do not create duplicate effective side effects.

**Runner tests**
- Starts once.
- Progress monotonicity.
- Every phase boundary emitted, including fast mode and delayed ticks.
- Transition to ANALYZING at 96%.
- Idempotent finalization and restart recovery.

**End-to-end tests**
- Full browser journey from registration through intake, payment, scan, report, download, and admin intervention.
- Clean database initialization with Docker Compose.
- Both seeded customer accounts and admin account can sign in as expected in the local environment.

## Acceptance criteria

The release is accepted only when all of the following are true:

1. Intake submission reaches `AWAITING_PAYMENT` with a quote and 30-minute expiry.
2. Successful simulated payment moves the order to `QUEUED`; runner starts scanning within two ticks under normal operation.
3. Progress increases monotonically and all seven phases are recorded in order.
4. Completion persists findings and report JSON and reaches `DELIVERED` with notifications and outbox email records.
5. Report is viewable and downloadable as HTML; all required surfaces contain the canonical disclaimer.
6. Admin can perform legal transitions; illegal transitions return 409 and persist nothing.
7. Every state transition and phase mutation has the required event/audit trail.
8. Same seed and inputs yield identical findings.
9. Payment failures leave the order unpaid and retryable; expired quotes cannot be paid.
10. Customer ownership boundaries and admin-only operations are enforced by APIs, not just page navigation.
11. Clean Docker Compose startup and seed complete successfully.
12. The complete 10-step walkthrough below is actually executed and its result is recorded in README.

## Verified end-to-end README walkthrough (to be completed after implementation)

The following ten steps are the required verification script. They must not be described as verified until actually executed against a clean Docker Compose volume:

1. Start the stack from a clean volume with `docker compose up --build`.
2. Confirm database initialization and seed completion in container logs.
3. Register a fresh customer and confirm redirect to dashboard.
4. Submit a case with consent and confirm `AWAITING_PAYMENT` plus quote expiry.
5. Pay the quote and confirm payment reference, `PAID`, and `QUEUED` transitions.
6. Watch the order progress through all seven phases to `DELIVERED`.
7. Open the report and verify synthetic disclaimer, findings, summary, and JSON data.
8. Download the standalone HTML report and verify the highlighted disclaimer.
9. Sign in as admin, force one legal transition on a suitable seeded/test order, and verify the reason.
10. Inspect OrderEvent, AuditLog, notifications, and outbox records and confirm consistent history.

The README must include the actual test command output and the date/environment of this walkthrough. No green output or successful verification is to be fabricated.

# Risks and mitigations

| Risk | Severity | Required mitigation |
|---|---|---|
| Synthetic results mistaken for actual recovery | Critical | Immutable disclaimer, simulation naming, no real chain integrations, synthetic identifier namespace |
| Seed phrases/private keys entered into notes | High | Do not request secrets; explicit warning; best-effort pattern checks; avoid logging sensitive input |
| Known seeded admin password on public host | High | Local-only credentials; deployment guard and credential override/rotation |
| Concurrent payment requests | High | Transactional state update and idempotent authorization semantics |
| Multiple runner instances | High | Single-instance deployment guard; document queue/lease upgrade before scaling |
| Duplicate report finalization | High | Idempotent finalization and notification/outbox writes |
| Inconsistent audit history | High | Transactional transition service and tests for event/audit atomicity |
| Floating-point money calculations | Medium | Decimal or integer cents |
| Non-deterministic generated dates | Medium | Anchor relative dates to order creation timestamp |
| False implication from recoverability scores | High | Label all scores and conclusions synthetic; never call them real recovery probabilities |
| Data retention uncertainty | High before public production | Approve retention/deletion policy and backup schedule before production launch |
| Dependency compatibility drift | Medium | Supported release lines, exact lockfile, CI, dependency audit |
| Railway deployment mismatch | Medium | Document separate app/database services; do not promise unchanged Compose execution |

# Decision log and open items

| ID | Topic | Current recommendation | Status |
|---|---|---|---|
| D-01 | Source says eight tables but specifies seven | Keep seven defined entities for PRD; assess need for an eighth in Phase 3 | Open technical clarification |
| D-02 | Synthetic address namespace | Prefix all generated identifiers with a visibly synthetic namespace; never emit copyable canonical wallet addresses | Requires product approval |
| D-03 | Seeded credentials | Preserve exact credentials for local/demo seed; block unsafe defaults on public deployments | Recommended security requirement |
| D-04 | Retention and deletion | Define retention, account deletion, and backup retention before production launch | Open policy requirement |
| D-05 | Outbox viewer | Include an admin outbox inspection screen as part of the full ops experience | Recommended v1 scope |
| D-06 | TypeScript and supporting packages | Select exact compatible supported versions during Phase 3 dependency verification; commit exact lockfile | Deferred to architecture |
| D-07 | Admin transition options | Show only currently legal successors while retaining server-side validation | Recommended UX rule |
| D-08 | PAYMENT_FAIL_RATE default | Default to zero for predictable seeded demos; tests explicitly exercise failure | Recommended configuration |

# Phase 2 exit criteria

Phase 2 is ready for approval when:

- Product vision, audience, and v1 scope are agreed.
- Customer, admin, and system actors and permissions are clear.
- Core customer and operations journeys are specified.
- Functional requirements and acceptance criteria are testable.
- Lifecycle, pricing, payment, scan, report, notification, and audit rules are explicit.
- API surface and data entities are documented.
- Non-functional, security, privacy, and deployment requirements are identified.
- Conflicts and unresolved decisions are visible rather than silently assumed.

**Current Phase 2 status:** PRD drafted and ready for review. Phase 3 begins after product approval and resolution or explicit acceptance of the open decisions that affect data model and trust boundaries.

# Source basis and external technical references

## User-provided project specification

- CRS verbal specification: product purpose, actors, architecture, database entities, state machine, APIs, frontend pages, simulation engine, runner, email/outbox, tests, and deployment.
- User's Phase 1 decisions: portfolio/sales/training priorities; immutable honesty layer; simulated payments; Docker Compose; supported version policy; fixed prices; seed accounts and seven lifecycle orders; 60-second and 10-second scan modes; full admin console; full repository/documentation delivery.

## Official technical references checked on 7 December 2026

- Next.js Support Policy: https://nextjs.org/support-policy
- Prisma ORM Release Status: https://www.prisma.io/docs/orm/release-status
- Prisma ORM Versioning and Support Policy: https://www.prisma.io/docs/versioning-and-support
- Node.js Release Schedule: https://github.com/nodejs/Release

These references inform the technology support baseline only. Exact package patches and compatibility must be reconfirmed when implementation begins.