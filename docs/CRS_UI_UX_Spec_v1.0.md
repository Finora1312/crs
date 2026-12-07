# CRS — UI/UX Design Specification

**Document ID:** CRS-UX-001  
**Version:** 1.0  
**Phase:** 4 — UI/UX Design  
**Status:** Approved design direction; specification complete  
**Design direction:** HYBRID — light customer workspace / dark operations console  
**Date:** 7 December 2026  
**Product:** Crypto Recovery Scan Simulator (CRS)

---

## 1. Executive design decision

The approved HYBRID direction establishes two coordinated visual environments:

- **Customer application:** light, calm, high-trust SaaS interface with white surfaces, pale neutral backgrounds, strong typography, restrained emerald accents and clear progress communication.
- **Operations console:** dark, information-dense workspace with deep green/slate surfaces, high-contrast tables, status-coded data and a restrained emerald action accent.

Both environments share the same component behavior, information hierarchy, status semantics, spacing scale, iconography, accessibility rules and CRS identity. Only the theme tokens and density change. This avoids making the customer product feel like a technical terminal while giving operations staff a focused workspace for monitoring and intervention.

The visual system must make the simulation boundary unmistakable. It must not imply that CRS connects to a blockchain, accesses wallets, verifies assets on-chain, or recovers cryptocurrency. Words such as *simulated*, *synthetic*, and *simulation score* are used wherever values could otherwise be mistaken for real findings.

## 2. Design objectives and principles

1. **Trust before spectacle.** The product should look like a professional case-management workflow, not a fictional live blockchain dashboard.
2. **The simulation boundary is persistent.** Disclaimers are product behavior, not optional decoration. No user role or configuration can hide them.
3. **One obvious next action.** Each screen has a primary action and a clear secondary action. Irreversible operations require an explicit confirmation.
4. **Progress is legible.** Customers can understand the current stage, what has completed, what remains, and what the displayed values mean.
5. **Customer and operations views are intentionally different.** Customer screens explain; operations screens expose detail and controls.
6. **Status is never communicated by color alone.** Every status includes a text label and, where useful, a semantic icon.
7. **No secret collection.** Intake may describe a lost key or seed phrase but must never ask for the secret itself.
8. **Reproducible, not deceptive.** Synthetic results are deterministic for the same order seed, visibly marked `SIM:`, and described as fictional.
9. **Responsive by default.** Tables, timelines, dialogs and forms remain usable on mobile as well as desktop.
10. **Accessible interaction.** Keyboard, screen-reader, zoom and reduced-motion behavior are designed into components rather than added at the end.

## 3. Actors, permissions and interface boundaries

| Actor | Primary need | Permitted UI | Must not see or do |
|---|---|---|---|
| Visitor | Understand CRS and decide whether to try the demo | Landing, login, registration, public pricing/method | Customer case data, admin screens |
| Customer | Submit a case, pay the simulated quote, follow the scan and inspect the report | Own dashboard, own orders, intake, payment action, own report, own notifications | Another customer's order, audit metadata, admin controls, real payment methods |
| Admin / Operations | Monitor the whole simulator and intervene safely | All orders, customers, payment attempts, findings, event/audit history, notifications, outbox, system health, legal transition controls | Secrets, real wallet credentials, real blockchain controls or actual payment processing |
| System runner | Advance work and record automation | No human UI role; its actions appear as system-attributed events and audit records | Interactive access or customer impersonation |

Authorization is enforced on the server for every page and data request. Hiding an admin link is not an authorization control. Customer order links and report endpoints must be owner-scoped. The interface must never rely on client-side role state as the sole security check.

## 4. Information architecture and navigation

### 4.1 Route map

**Public**

- `/` — landing page, what CRS does, seven phases, pricing, fixed simulation notice, demo entry points.
- `/login` — sign in.
- `/register` — create an account.

**Customer**

- `/dashboard` — own orders, active scan summary, recent notifications, new scan action.
- `/orders/new` — guided intake and quote creation.
- `/orders/[id]` — case overview, quote/payment state, live simulated progress, findings when ready, customer event timeline.
- `/orders/[id]/report` — delivered report, notice, summary, methodology, per-chain breakdown, findings, HTML and JSON exports.
- `/notifications` — in-app notifications and read state.

**Operations / Admin**

- `/admin` — operating overview and status distribution.
- `/admin/orders` — searchable/filterable order register.
- `/admin/orders/[id]` — case control room with details, payment attempts, findings, events, audit trail and allowed transitions.
- `/admin/customers` — customer directory and customer-level case list.
- `/admin/payments` — payment-attempt ledger, outcomes and idempotency references.
- `/admin/events` — system-wide customer-visible order event stream.
- `/admin/audit` — immutable operations audit stream.
- `/admin/notifications` — notification delivery and association view.
- `/admin/outbox` — email outbox, subject/body preview, status and timestamps.
- `/admin/health` — database, runner, queue and environment readiness indicators.

### 4.2 Navigation shells

**Customer shell — light theme**

- Top navigation, 68 px desktop height: CRS wordmark, `Dashboard`, `New scan`, `Notifications` with unread count, account menu.
- Content width: 1,200–1,280 px; centered on wide screens.
- On mobile, compact top bar with menu sheet; keep `New scan` as the most prominent action where space allows.
- The persistent application-level simulation label appears in the header or immediately below it on all authenticated customer pages. The full canonical disclaimer is shown on the landing page/intake consent and report surfaces.

**Operations shell — dark theme**

- Fixed/collapsible left sidebar, 248 px expanded; top utility bar for page title, runner status, admin identity and sign out.
- Primary content width fills available space; use a 12-column desktop grid for dashboard and detail layouts.
- On tablet, sidebar collapses to icon rail; on mobile, it becomes a drawer. Tables become compact row cards or horizontally scrollable only when column relationships cannot be preserved otherwise.
- Runner indicator reads `Simulation runner: healthy / delayed / stopped`; it must not say `Blockchain live` or imply external network connectivity.

### 4.3 Navigation behavior

- Current route is visibly indicated and announced to assistive technology.
- Admin navigation is rendered only for admins, but server authorization remains mandatory.
- Breadcrumbs are used for nested order and admin detail screens.
- Browser back/forward navigation must preserve sensible filter and list context.
- No dead links, decorative buttons or placeholder actions may ship.

## 5. Visual design system

### 5.1 Brand expression

CRS is a case-processing simulator. The visual identity is precise, composed and modern. The wordmark is text-first (`CRS`) with a small emerald geometric scan mark. A pulsing indicator may be used only when the local simulation runner is actually healthy and active; use a static indicator with text when reduced motion is enabled. No chain logos or coin marks should be used in a way that suggests partner, exchange or blockchain affiliation.

### 5.2 Color tokens

| Token | Light customer | Dark operations | Use |
|---|---|---|---|
| `canvas` | `#F5F8F6` | `#0B1411` | Page background |
| `surface-1` | `#FFFFFF` | `#111F1A` | Cards and panels |
| `surface-2` | `#EEF3F0` | `#172720` | Secondary panels and table headers |
| `border` | `#DCE6E0` | `#294037` | Dividers and outlines |
| `text-primary` | `#17231D` | `#EAF3EE` | Main text |
| `text-secondary` | `#53665C` | `#A9BBB1` | Supporting text |
| `text-muted` | `#65766D` | `#8EA197` | Metadata and timestamps |
| `accent` | `#087A55` | `#34D399` | Primary actions and active navigation |
| `accent-soft` | `#E6F5ED` | `#123A2B` | Highlight surfaces |
| `info` | `#245FA6` | `#75B7FF` | Informational/queued states |
| `warning` | `#9A5A00` | `#F4BE65` | Payment required / attention |
| `danger` | `#B42318` | `#FF8D86` | Failures and destructive actions |
| `success` | `#167447` | `#6EE7A8` | Delivered / successful simulated action |
| `discovery` | `#6C48A8` | `#C5A6FF` | Refund and analysis distinctions |

Status text and icons must retain sufficient contrast against each chip background. The visual tokens are starting values; the implementation QA pass must verify WCAG 2.2 AA contrast on actual rendered states, including hover, focus and disabled states.

### 5.3 Typography

- Primary family: Inter; fallbacks: `ui-sans-serif`, system sans-serif.
- Numeric identifiers, public order references, timestamps and hash-like IDs use a tabular or monospace face for alignment, not for long body copy.
- Body default: 14–16 px with 1.45–1.6 line height.
- Page title: 28–32 px desktop, 24–28 px mobile.
- Section title: 18–20 px.
- Table text: 13–14 px; do not reduce below 12 px for dense metadata.
- Use sentence case. Avoid all-caps labels except short eyebrow tags such as `SIMULATION`.

### 5.4 Spacing, sizing and elevation

- Base spacing unit: 4 px. Common gaps: 8, 12, 16, 20, 24, 32, 40, 48 px.
- Card radius: 12 px; input/button radius: 8 px; pill radius only for badges.
- Input height: 44 px minimum; primary action height: 44–48 px.
- Desktop content padding: 32 px; tablet: 24 px; mobile: 16 px.
- Use subtle borders first; shadows are reserved for menus, popovers and elevated dialogs.
- Avoid excessive glassmorphism, gradients, glow effects or animated numeric counters.

### 5.5 Iconography and motion

- Use one consistent outline icon family and consistent 16/18/20 px sizing.
- Icons supplement text; they do not replace labels for important actions or statuses.
- Motion is brief and functional: button feedback, progress movement and drawer/dialog transitions.
- Respect `prefers-reduced-motion`. Never rely on pulsing, color cycling or animation to indicate a state.

## 6. Status language and visual semantics

All thirteen lifecycle states must have a single shared label, semantic color and icon mapping used in customer lists, order detail, admin lists, filters, notifications and audit/event references.

| Canonical state | Customer-facing label | Tone | UX treatment |
|---|---|---|---|
| `SUBMITTED` | Submitted | Neutral | Received; awaiting intake checks |
| `VALIDATED` | Intake validated | Neutral | Intake checks passed |
| `QUOTED` | Quote prepared | Neutral | Price calculated |
| `AWAITING_PAYMENT` | Payment required | Warning | Quote and expiry shown; payment action available |
| `PAID` | Payment simulated | Info | Payment accepted in simulation |
| `QUEUED` | Queued | Info | Waiting for runner |
| `SCANNING` | Simulation scanning | Info / active | Progress bar and current phase; motion is subtle |
| `ANALYZING` | Preparing synthetic findings | Discovery | Final phase processing; progress remains visible |
| `REPORT_READY` | Report ready | Success-soft | Report is available; delivery step may be brief |
| `DELIVERED` | Delivered | Success | Report links enabled |
| `CANCELLED` | Cancelled | Neutral | Terminal; explain cancellation timestamp/reason where safe |
| `FAILED` | Failed | Danger | Safe error message and admin support context |
| `REFUNDED` | Simulated refund issued | Discovery | Terminal; label refund as simulated |

Rules:

- Never present `PAID` as a real card charge. Use `Payment simulated` or `Simulated payment accepted`.
- Never use `Recovered`, `Funds found`, `Wallet verified` or `On-chain confirmed` as a customer-facing status.
- `DELIVERED` means the synthetic report was delivered, not that cryptocurrency was recovered.
- `REFUNDED` means a simulated refund state was recorded; it is not a bank or card refund.
- The server provides the legal target states to the admin form. The API revalidates every action. The UI must not invent transition legality.

## 7. Customer journey specifications

### 7.1 Visitor → account

1. Visitor lands on `/` and understands within the first viewport that this is a simulation.
2. Hero copy explains the workflow: submit an incident summary, receive a simulated quote, watch seven synthetic processing phases, inspect a synthetic report.
3. Primary CTA: `Start a simulation`; secondary CTA: `View pricing` or `Sign in` depending on session.
4. A concise three-step explainer shows `Submit case → Simulated scan → Synthetic report`.
5. Pricing cards list BASIC $29, STANDARD $79 and DEEP $199. The MULTI selection adds a 1.35 multiplier and the final quoted value is shown before payment.
6. The complete canonical simulation notice is visible before a visitor creates an account or submits data.

### 7.2 Registration and login

- Registration fields: name, email, password, confirm password (client-side confirmation only; never send confirmation separately), required acknowledgement that CRS is a simulator.
- Login fields: email and password.
- Inline validation is shown adjacent to each field; form-level authentication errors are shown in a live region without disclosing whether an email address exists.
- Submit button shows a loading state and is disabled during submission. Password fields include a show/hide control with accessible name.
- After success, route to `/dashboard`; if the visitor was attempting a protected page, preserve and validate a safe same-origin return path.
- Seed credentials are for the local demo environment only and must never appear in a public production UI or public README.

### 7.3 New scan — guided intake

Use a three-step wizard with a persistent step indicator. Keep entered values when moving backward. Each step validates before advancing; final submission is disabled until all required validation and consent rules pass.

**Step 1 — Case context**

- Case subject / case label (required).
- Contact email (required; prefill from account but editable if product rules permit).
- Incident category (lost access, forgotten password, sent to wrong address, exchange/custody issue, suspected transfer or other; labels must not invite entry of a secret).
- Incident date (optional).
- Case notes (optional; length limit and inline helper text).

**Step 2 — Wallet and network context**

- Wallet/network selector: Bitcoin, Ethereum, Solana, TRON, or Multi-chain.
- If Multi-chain is selected, allow selection of supported networks; selection must not silently add an unselected chain.
- Asset/token is a separate selector from network. Show valid pairs only, including Ethereum USDT (ERC-20) and TRON USDT (TRC-20) as distinct options.
- Optional public wallet address / public identifier. Helper text: `Public identifier only. Do not enter a seed phrase, private key, wallet password, exchange password or recovery code.`
- Validation must not require a plausible real address for every scenario; this is a simulation intake, and supplied public identifiers are not queried.

**Step 3 — Plan, quote and consent**

- Tier cards: BASIC $29, STANDARD $79, DEEP $199.
- Clearly show selected network scope, base tier price, multi-chain multiplier when applicable, total simulated quote, currency USD and quote expiry (30 minutes after creation).
- Explain that payment is simulated; do not show card brands, card fields, bank fields or a processor badge.
- Show the full canonical disclaimer in a highlighted panel.
- Required consent checkbox confirms the user understands the data and payment are simulated and confirms they are not entering secrets.
- Primary CTA: `Create simulated quote`.

After submission, navigate to the new order detail route. The order should land in `AWAITING_PAYMENT` with quote and expiry details, and the customer sees a single clear next step.

### 7.4 Simulated payment and retry

- Payment section is a prominent card in `AWAITING_PAYMENT` state.
- Show public order ID, quote total, quote expiry and the fixed statement `No card details are collected. This is a simulated payment only.`
- Primary CTA: `Authorize simulated payment`.
- Do not display card number, expiry, CVC, bank transfer, crypto transfer or wallet-connect controls.
- During authorization, show progress text `Authorizing simulation payment…` and prevent double submission.
- Success shows the generated simulated reference and the transition to `QUEUED` / `SCANNING`.
- Failure shows an actionable message, a failed payment attempt entry and a retry action where allowed. The order remains in `AWAITING_PAYMENT` after a declined simulation attempt.
- Prevent duplicate payment requests using a disabled busy state plus server-side idempotency.

### 7.5 Scan monitoring

The order detail page is the customer's central control surface.

**Top summary**

- Public order ID, status badge, tier, quoted amount and created timestamp.
- Quote/payment card changes based on lifecycle state.
- `Cancel order` appears only while the state machine permits customer cancellation; otherwise it is absent or disabled with a reason.

**Progress module**

- Show percentage, accessible progress bar, current phase title, phase description and configured scan state.
- Render all seven phases in a vertical timeline or compact stepper. Completed phases use a check icon; current phase is highlighted; pending phases are neutral.
- Phase schedule: Chain index snapshot 0–10%; Address derivation sweep 10–32%; Ledger reconciliation 32–52%; Cluster and heuristic matching 52–72%; Balance verification 72–86%; Recoverability scoring 86–96%; Report assembly 96–100%.
- Crossing 96% moves the order lifecycle into `ANALYZING`; the UI continues the same seven-phase view, rather than suggesting a separate eighth stage.
- Explain that progress reflects the simulator's configured duration. No UI control exposes `SIM_DURATION_MS`.
- Use persisted progress/timestamps. On refresh or restart, render the latest server state rather than a local-only animation.

**Event timeline**

- Show customer-visible status and phase events chronologically with readable local dates and exact timestamp on hover/focus or in expanded detail.
- Do not expose internal stack traces, secret values or admin-only audit metadata.
- Poll active orders at the agreed cadence and stop polling when a terminal state is reached. If refresh fails, show `Connection interrupted — last update at …` and retry without resetting visible state.

**Terminal states**

- `DELIVERED`: show `View report` and `Download HTML` / `Download JSON` actions.
- `FAILED`: show a plain-language safe message and latest visible event; do not invent customer repair steps.
- `CANCELLED`: show cancellation confirmation and no payment action.
- `REFUNDED`: show `Simulated refund issued` and link to order history.

### 7.6 Report review and downloads

Report page structure:

1. Report title, public order ID, delivery timestamp and tier.
2. Full canonical simulation notice in a high-contrast highlighted panel before findings.
3. Summary cards: synthetic finding count, total synthetic value (USD), synthetic verified-value subtotal and candidate count.
4. Methodology section listing the seven simulation phases; state explicitly that no external chain data was queried.
5. Per-network breakdown with network and token standard kept distinct.
6. Findings table with synthetic identifier, network, asset, native balance, synthetic USD value, transaction count, simulated last-activity date, simulation score, classification and explanatory note.
7. HTML and JSON export actions.

Report language:

- Use `Synthetic finding`, `Synthetic balance`, `Simulation score` and `Synthetic USD value`.
- Avoid `Recovered balance`, `Verified on-chain`, `Real wallet`, `Recovery probability` and `Funds located`.
- `VERIFIED` is a synthetic classification label only; display it as `Verified (simulation)` or add a persistent note explaining the label is not on-chain verification.
- Score helper text: `A synthetic workflow score generated for demonstration. It is not a probability that funds can be recovered.`
- Any generated address is visibly prefixed with `SIM:` and should copy with the prefix intact.

**Download behavior**

- HTML export is a standalone document with inline styling, a conspicuous highlighted canonical notice, report metadata, methodology and findings.
- JSON export contains a top-level `disclaimer` field with the exact canonical text, plus `isSynthetic: true` or equivalent flags on every finding.
- Downloads are unavailable until report data is persisted and the order is delivered.
- File names include the public order ID and format, e.g. `CRS-RCS-XXXXXX-report.html` and `.json` (using the actual public order ID; examples are illustrative only).

### 7.7 Customer notifications

- Provide an unread count in the top navigation.
- Notifications show title, concise body, relative time and a link to the related order when present.
- Mark-as-read is explicit and scoped to the current user.
- Provide clear empty state `You're all caught up.`
- Do not expose internal email delivery metadata in the customer notification list.

## 8. Operations console specifications

### 8.1 Operations dashboard — `/admin`

**Primary purpose:** explain simulator health and overall case throughput immediately.

- KPI cards: total orders, orders by active lifecycle status, delivered count, simulated payment total, average simulated turnaround.
- Revenue/amount metric must be labelled `Simulated payment total`, never real revenue.
- Status distribution chart with a textual table equivalent for accessibility.
- Active work panel showing queued/scanning/analyzing orders, progress and current phase.
- Recent activity feed from order events and audit events, clearly distinguishing `CUSTOMER`, `ADMIN` and `SYSTEM` actors.
- Runner health card showing last successful tick, queue depth, oldest active order and heartbeat freshness.
- Empty, delayed and stopped states must be distinct; never show a green `Healthy` state from a stale heartbeat.

### 8.2 Order register — `/admin/orders`

- Search by public order ID and customer email.
- Filters: status, tier, network/wallet type, created date range and payment state.
- Columns: public ID, customer, lifecycle state, progress/phase, tier, simulated quote, simulated value, created timestamp, last update and action.
- Sorting for created date, last update, quote amount and status.
- Pagination or server-driven cursor controls; no unbounded all-orders list.
- Row click opens the admin order detail. Keep search/filter query state in the URL.
- On mobile use compact cards with the public ID and state as the first line.

### 8.3 Order control room — `/admin/orders/[id]`

Use a two-column desktop layout with a persistent summary rail and a primary detail region.

**Summary rail**

- Public ID, lifecycle state, customer identity, tier, quote, payment state, created/updated timestamps and progress.
- Sensitive personal fields are minimized and only shown where operationally required.

**Primary tabs/sections**

- Overview: intake summary and current status.
- Findings/report: synthetic findings and report generation state.
- Payment attempts: chronological attempts, results, references and idempotency markers; no payment instrument data exists.
- Customer events: exact event chronology visible to customer.
- Audit log: actor, role, action, reason, timestamp and structured metadata.

**Admin transition panel**

- Render only the legal next states returned by the domain layer for the current state and actor role.
- Require a non-empty reason; helper text explains it is recorded in the audit history.
- Before applying, show a confirmation dialog with current state, target state, stated reason and any known side effects.
- Disable duplicate submit; after success refresh all relevant panels and show a success announcement.
- If server rejects the transition, retain the form values and show the server's safe validation error.
- Refund is clearly labelled `Issue simulated refund`; it must not imply a real financial transfer.

### 8.4 Customer directory — `/admin/customers`

- Search by name and email; show registration date, order count, most recent order and role.
- Customer detail opens a read-only customer profile with the customer's order history.
- Do not expose password hashes, JWT/session contents or sensitive request headers.
- No customer impersonation or password-reset control is included in v1 unless separately approved and secured.

### 8.5 Payment attempts — `/admin/payments`

- List payment attempts with public order ID, customer, attempt timestamp, amount, outcome, adapter reference and idempotency key (masked/truncated where appropriate).
- Use `Simulated authorization` as the operation name.
- Show failure reasons in safe, normalized language. Do not surface secrets or raw stack traces.
- Filters: success/failure, order, date and tier.
- No card or bank fields are present because none are collected.

### 8.6 Event stream — `/admin/events`

- System-wide customer-visible OrderEvent history with timestamp, order ID, event type, message and actor context if available.
- Filters by order, event type and time range.
- Link to the corresponding order control room.

### 8.7 Audit stream — `/admin/audit`

- Show actor, role (`CUSTOMER`, `ADMIN`, `SYSTEM`), action, target type/ID, reason/metadata summary and timestamp.
- Provide filter by actor, role, action, target and date.
- Audit rows are immutable from the UI; no edit/delete actions.
- The visual distinction between events and audit is explicit: customer timeline is a product communication; audit is the operations record.

### 8.8 Notifications and outbox

**`/admin/notifications`** shows in-app notification records, user, related order, title, created time and read state.

**`/admin/outbox`** shows recipient, `[SIMULATION]` subject, status, created/sent timestamp and a safe message preview. Detail view displays the complete body and the canonical disclaimer. Every email subject begins with `[SIMULATION]`; every email body contains the exact canonical notice. The admin may inspect records but may not remove or edit the disclaimer. No real email delivery is assumed unless a separate future integration is implemented.

### 8.9 System health — `/admin/health`

- Database readiness, app process status, runner heartbeat, runner lock/leadership status, tick duration, active order count, oldest active order age, outbox pending count and last error summary.
- Show environment variable names and safe non-secret values only. Never display `AUTH_SECRET`, full database URLs or credentials.
- A stale heartbeat is warning/danger, not healthy.
- Show the deployment mode as `Single-instance runner` with an explicit scale boundary; multi-replica execution is not supported unless runner leadership is managed.

## 9. Shared component specification

| Component | Required behavior |
|---|---|
| `AppShell` | Separate customer/admin theme, role-aware navigation, responsive behavior, semantic landmarks |
| `SimulationNotice` | Canonical notice or approved concise persistent label; never dismissible on required surfaces |
| `StatusBadge` | Shared mapping for all 13 states; text label and semantic tone; no color-only meaning |
| `PrimaryButton` / `SecondaryButton` | Disabled, loading and focus states; prevent double submit |
| `FormField` | Label, hint, validation error, required marker and accessible description relationship |
| `ProgressBar` | Numeric value, accessible role/label, phase text and no animation-only information |
| `PhaseStepper` | Seven fixed phases, completed/current/upcoming semantics, mobile vertical layout |
| `OrderTimeline` | Ordered chronological events, actor/type labels, timestamp and responsive wrapping |
| `MetricCard` | Label, value, context and trend only when backed by data; simulation values labelled clearly |
| `DataTable` | Keyboard-accessible sort/filter/pagination, empty/loading/error states, responsive fallback |
| `ConfirmDialog` | Focus trap, labelled title/body, safe cancel path, destructive action clarity |
| `Toast/Alert` | Announced to assistive technology; persistent inline alert for important failures |
| `EmptyState` | Plain-language explanation and one relevant next action |
| `Skeleton` | Match final geometry; no misleading fake values |
| `NetworkAssetTag` | Always show network and token standard separately where applicable |
| `SyntheticValue` | Prefix or label monetary/balance metrics as synthetic on every context where ambiguity exists |

## 10. Forms, validation and error presentation

- Every input has a persistent visible label. Placeholder text is never the only label.
- Validation occurs on blur and on submit; avoid noisy validation while a user is still typing.
- Field errors are specific and explain how to fix the issue.
- Form-level errors appear at the top and are announced by a live region.
- Do not echo secret-like input values into errors or logs.
- Case notes have a character counter near the limit and a clear maximum.
- Public-address input includes an explicit warning that CRS does not query it and that secrets must not be entered.
- Currency and quote totals use locale-aware formatting with two decimal places. Store/display money in exact cents/decimal semantics, not binary floating-point approximations.
- If quote expires, show `This quote has expired. Create a new quote to continue.` and disable authorization.

## 11. Empty, loading, error and edge states

Every data-backed screen must define these states:

| State | UX response |
|---|---|
| Initial loading | Skeleton matching the final layout; no false metrics |
| Empty list | Explain there are no records and show one next action if applicable |
| Validation failure | Inline field errors plus summary; preserve safe input values |
| Authentication failure | Generic sign-in error; no account enumeration |
| Forbidden | Access denied page; do not render protected data then hide it |
| Not found | Clear not-found state with safe route back |
| Payment failure | Retain quote if still valid, record attempt and permit retry if legal |
| Quote expired | Disable payment action and explain re-quote path |
| Runner delayed | Show last update and delayed state; never simulate progress client-side |
| Network interruption | Preserve last persisted state, show stale timestamp and retry affordance |
| Report not ready | Explain that report exports unlock after delivery; no empty fake report |
| Export failure | Inline retry message and retain report page content |
| Transition rejected | Show server-authoritative message and retain admin reason field |
| Unread count unavailable | Keep navigation usable and show non-blocking status |
| Outbox empty | Explain that generated emails appear here as simulation records |

## 12. Responsive behavior

Target ranges (implementation breakpoints may use framework-standard values if mapped consistently):

- **Wide desktop:** 1,440 px and above. Customer content capped at 1,280 px; admin uses full workspace.
- **Desktop:** 1,024–1,439 px. Keep admin sidebar and primary/secondary columns, reduce padding.
- **Tablet:** 768–1,023 px. Collapse admin sidebar to icon rail; stack customer dashboard cards; tables allow controlled horizontal scroll or card layout.
- **Mobile:** below 768 px. Single-column layouts, drawer navigation, full-width actions, stacked metrics, vertical phase stepper, dialogs sized to viewport with safe-area padding.

No critical action should require hover. Touch targets should be at least 44 by 44 CSS pixels where practical. Order IDs and long synthetic identifiers wrap or use an accessible copy action rather than causing page overflow.

## 13. Accessibility acceptance baseline

Target WCAG 2.2 AA for all v1 routes and states.

- Semantic page landmarks and a logical heading hierarchy.
- Full keyboard access and visible focus indicators in both themes.
- Dialog focus management, Escape behavior where safe, and focus return to the opener.
- Labels and errors programmatically associated with inputs.
- Screen-reader status updates for payment results, progress changes, toast messages and transition results; avoid announcing every 1.5-second polling tick.
- Progress has numeric text and accessible value semantics.
- Tables have header associations, captions or accessible names, and a mobile alternative that preserves meaning.
- Status and chart data include text equivalents.
- Contrast meets AA in normal, hover, focus, selected, disabled and status states.
- Reduced-motion preference is respected.
- Zoom to 200% without loss of core functionality; reflow at 320 CSS px except for genuinely two-dimensional data tables, which provide a usable alternative.
- Link text is descriptive; icon-only controls have accessible names.

## 14. Content and terminology rules

### Approved terms

- `Simulation`, `synthetic`, `simulated payment`, `synthetic finding`, `synthetic value`, `simulation score`, `simulation runner`, `report delivered`.
- `Public wallet address` only for an optional public identifier.
- `Network` and `asset/token standard` are separate labels and selectors.

### Prohibited or restricted terms

Do not use the following as factual claims: `recovered funds`, `real balance`, `blockchain verified`, `on-chain confirmed`, `funds located`, `recovery guaranteed`, `recovery probability`, `actual wallet activity`, `live blockchain scan`.

The synthetic `VERIFIED` classification must always be qualified in customer-facing text. `Total value found` must be renamed `Total synthetic value represented` or an equally explicit approved label.

### Canonical disclaimer — exact text

> SIMULATION NOTICE: This report contains synthetic data produced by CRS. No blockchain was queried, no wallet was accessed, and no cryptocurrency was located or recovered. Addresses, balances, transactions, scores, and conclusions are fictional and must not be used for financial, legal, tax, or recovery decisions. CRS v1 is a demonstration and training simulator, not a recovery service.

The exact string is a server-side fixed constant. It is required on the landing page and intake consent flow, report page, report JSON `disclaimer` field, standalone HTML export highlighted box, and every outbox email body. Every outbox email subject begins with `[SIMULATION]`. The UI may add concise persistent `SIMULATION` labels elsewhere, but may not rewrite or replace the canonical wording where it is required.

## 15. Pricing and numeric presentation

| Tier | Base USD price | Display helper |
|---|---:|---|
| BASIC | $29.00 | Core simulated case workflow |
| STANDARD | $79.00 | Extended synthetic analysis workflow |
| DEEP | $199.00 | Expanded synthetic analysis workflow |

Multi-chain quote = selected tier base price × 1.35. Example: STANDARD multi-chain = $106.65. The displayed quote must be computed server-side and repeated exactly in the confirmation/payment panel. Always show the multiplier and resulting total before simulated authorization. Do not imply that higher tiers increase actual recovery likelihood.

## 16. Design QA and usability test plan

The UI/UX design is accepted when all checks below can be demonstrated in the implemented app:

1. A first-time visitor recognizes the simulator boundary before entering any information.
2. A visitor can register and reach the customer dashboard without role ambiguity.
3. A customer can complete the three-step intake with correct network/token distinctions and without any field requesting secrets.
4. Quote display matches the approved fixed tier prices and 1.35 multi-chain multiplier, including exact cent formatting and 30-minute expiry.
5. Payment screen presents no card, bank, crypto-transfer or wallet-connect fields.
6. Payment success, failure and retry states are understandable and duplicate submission is prevented.
7. Customer can watch all seven scan phases and distinguish SCANNING from ANALYZING.
8. Persisted progress survives refresh; the UI never invents client-only progress.
9. Every one of the thirteen order statuses uses the same label and visual mapping across customer and admin contexts.
10. Delivered report shows the full canonical disclaimer before synthetic findings and qualifies the `VERIFIED` classification and scores.
11. HTML and JSON exports retain the required disclaimer and synthetic flags.
12. All outbox emails use the `[SIMULATION]` subject prefix and contain the canonical disclaimer.
13. Admin can find an order, inspect payment attempts, customer events and audit history, and apply only legal transitions with a mandatory reason.
14. Admin can inspect customers, notifications, outbox and runner/system health without seeing secrets.
15. Empty, loading, failure, stale and no-data states are designed for every data-backed route.
16. All core journeys work at 320 px mobile width, tablet and desktop.
17. Keyboard-only operation, focus management, screen-reader labels, reduced-motion and contrast checks pass.
18. No UI label or animation implies a live blockchain connection, real wallet access or actual recovery.

## 17. Phase 5 implementation handoff

### 17.1 Approved technical baseline refresh

For the implementation lock, use:

- Next.js 16.x App Router on the Node.js runtime.
- Node.js 26.x Active LTS as the container and CI runtime baseline.
- Prisma ORM 7.x stable GA with PostgreSQL and the matching `@prisma/adapter-pg` driver adapter.
- TypeScript with a version compatible with the selected Next.js and Prisma patches.
- Tailwind CSS 3.4 unless the locked dependency matrix identifies a concrete incompatibility.
- `jose` session cookies, `bcryptjs`, Zod, Vitest and Playwright, subject to patch-level advisory and compatibility checks.
- npm with a committed `package-lock.json`; no floating dependency or container image tags.

Prisma ORM 8 is not selected while its official documentation marks it as a release candidate. Keep Prisma CLI, client and adapter on the compatible Prisma 7 family. Use the Prisma 7 PostgreSQL driver adapter pattern and `prisma.config.ts`.

### 17.2 Build sequence

| Epic | Scope | Exit evidence |
|---|---|---|
| P5-01 Repository foundation | Git repo structure, package manifest/lock, Next app, TypeScript, lint, test runner, CI | Clean install, typecheck, lint, unit test and production build in CI |
| P5-02 Design system and shells | Tokens, light customer shell, dark admin shell, navigation, shared UI primitives | Responsive shell screenshots and component-level tests |
| P5-03 Authentication and authorization | Registration/login/logout, secure session, customer/admin route protection | Auth integration tests and unauthorized-access E2E cases |
| P5-04 Domain and persistence | Prisma models, migrations, state machine, pricing, audit/event services | PostgreSQL integration tests for invariants and transition history |
| P5-05 Customer case journey | Intake, quote, simulated payment, dashboard, order tracker | E2E register → intake → payment → scan progression |
| P5-06 Simulation runner | Seven phases, advisory lock, restart behavior, idempotent finalization | Runner concurrency and restart recovery tests |
| P5-07 Reports and messages | Deterministic findings, JSON/HTML, notifications and outbox | Determinism/export/disclaimer invariant tests |
| P5-08 Admin operations | Dashboard, orders, customers, payments, events, audit, notifications, outbox, health | Admin E2E and authorization tests |
| P5-09 Release hardening | Docker Compose, seed data, docs, security review, full E2E and accessibility | Clean clone/compose verification and evidence-based release checklist |

### 17.3 Frontend implementation boundaries

- Pages are server components by default; client components are limited to forms, polling, tabs, drawers, dialogs and other true interactions.
- Data access stays in server/domain modules; React client components never call Prisma directly.
- Shared design primitives live under `src/components/ui`; feature compositions live under `src/components/<feature>`.
- Domain truth (state transitions, pricing, phases, score wording, canonical disclaimer) is centralized and imported by both UI and API paths.
- Theme is route/shell-driven: customer group uses light tokens; admin group uses dark tokens. A user preference must not allow the customer UI to become inconsistent or hide required notices.
- Visual regression snapshots are taken only after deterministic seed data is stable.

### 17.4 GitHub repository readiness

The repository must include source, migration history, seed script, lockfile, Dockerfile, Compose, `.env.example`, tests, GitHub Actions CI, README, RUNBOOK and this design specification. `.env.example` contains placeholders only. No secret, live wallet key, customer data or real payment credential may be committed. A fresh clone must reproduce the local environment using the documented commands. GitHub publishing itself requires the destination repository and authorized account connection; no upload is claimed by this design document.

## 18. Phase 4 exit decision

**Phase 4 — UI/UX Design: COMPLETE (specification gate).** The HYBRID visual direction is approved. The information architecture, customer journeys, admin operations screens, design tokens, component contracts, status language, responsive behavior, accessibility baseline, disclaimer placement and QA acceptance criteria are defined for implementation.

**Phase 5 — Development: READY TO START.** The implementation backlog and architecture handoff are defined. This is not a claim that the application has already been coded, installed, tested, deployed or uploaded to GitHub. Those are Phase 5/6 execution gates and require actual verification evidence.

---

## 19. Reference basis

This specification is derived from the CRS project brief, approved PRD v1.0 and approved Architecture v1.0. It preserves the approved trust boundary, pricing, state machine, seven phases, Prisma 7 architecture and simulation-only payment behavior. Where the source architecture's earlier runtime baseline named Node.js 24, the implementation handoff refreshes it to Node.js 26 because Node.js 26 is the Active LTS line as of 7 December 2026; Next.js 16 is Active LTS, and Prisma ORM 7 remains the stable supported GA line while Prisma ORM 8 is marked release candidate.