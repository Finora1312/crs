"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatUsd } from "@/domain/pricing";
import { SCAN_PHASES } from "@/domain/scan-phases";
import type { OrderStatus } from "@/domain/order-status";
import { StatusBadge } from "@/components/ui/status-badge";

type TrackerEvent = { id: string; type: "STATUS" | "PHASE"; message: string; createdAt: string };
type TrackerFinding = {
  id: string; chain: string; assetSymbol: string; network: string; syntheticIdentifier: string;
  nativeBalance: string; balanceUsdCents: number; recoverabilityScore: number; status: string; isSynthetic: boolean;
};
export type TrackerOrder = {
  id: string; publicId: string; status: OrderStatus; tier: string; walletType: string; incidentType: string;
  progress: number; currentPhase: string | null; quoteAmountCents: number; quoteExpiresAt: string;
  totalFoundCents: number; findingCount: number; createdAt: string; startedAt: string | null; finishedAt: string | null;
  findings: TrackerFinding[]; events: TrackerEvent[];
};

const terminal: OrderStatus[] = ["DELIVERED", "CANCELLED", "FAILED", "REFUNDED"];
const cancelable: OrderStatus[] = ["SUBMITTED", "VALIDATED", "QUOTED", "AWAITING_PAYMENT", "QUEUED"];

export function OrderTracker({ initialOrder }: { initialOrder: TrackerOrder }) {
  const [order, setOrder] = useState(initialOrder);
  const [busy, setBusy] = useState<"pay" | "cancel" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => setOrder(initialOrder), [initialOrder]);

  useEffect(() => {
    if (terminal.includes(order.status)) return;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(`/api/orders/${order.id}`, { cache: "no-store" });
        if (!response.ok) return;
        const result = await response.json() as { order: TrackerOrder };
        if (active && result.order) setOrder(result.order);
      } catch {
        // Keep displaying the last persisted state during a temporary network outage.
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1500);
    return () => { active = false; window.clearInterval(timer); };
  }, [order.id, order.status]);

  const activePhaseIndex = useMemo(() => {
    if (order.status === "DELIVERED") return SCAN_PHASES.length - 1;
    return SCAN_PHASES.findIndex((phase) => order.progress >= phase.start && order.progress < phase.end);
  }, [order.progress, order.status]);

  async function pay() {
    setBusy("pay"); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/orders/${order.id}/pay`, {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ idempotencyKey: window.crypto.randomUUID() })
      });
      const result = await response.json() as { order?: TrackerOrder; error?: string };
      if (!response.ok || !result.order) { setError(result.error ?? "The simulated payment could not be completed."); return; }
      setOrder(result.order);
      setMessage("Simulated payment approved. No card or real money was used. Your case is now queued.");
    } catch { setError("We could not reach the simulated payment service. No real money was charged."); }
    finally { setBusy(null); }
  }

  async function cancel() {
    setBusy("cancel"); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ reason: "Customer requested cancellation." })
      });
      const result = await response.json() as { order?: TrackerOrder; error?: string };
      if (!response.ok || !result.order) { setError(result.error ?? "The case could not be cancelled."); return; }
      setOrder(result.order); setMessage("The case has been cancelled.");
    } catch { setError("We could not reach CRS. Please refresh the page."); }
    finally { setBusy(null); }
  }

  return (
    <div className="page-stack">
      <section className="page-heading-row">
        <div><div className="eyebrow">CASE WORKSPACE · {order.publicId}</div><h1>{order.publicId}</h1><p>Follow the persisted case status, scan stage and event history.</p></div>
        <StatusBadge status={order.status} />
      </section>
      <section className="content-card tracker-overview">
        <div className="tracker-top">
          <div><span className="card-kicker">CURRENT CASE STATUS</span><StatusBadge status={order.status} /></div>
          <div className="tracker-id"><span>CASE ID</span><b>{order.publicId}</b></div>
        </div>
        <div className="progress-heading">
          <div><span>SCAN PROGRESS</span><b>{order.progress}%</b></div>
          <span>{order.currentPhase ?? "Waiting for simulated payment"}</span>
        </div>
        <div className="large-progress" role="progressbar" aria-valuenow={order.progress} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${order.progress}%` }} />
        </div>
        <div className="phase-grid">
          {SCAN_PHASES.map((phase, index) => {
            const completed = order.status === "DELIVERED" || order.progress >= phase.end;
            const active = order.status !== "DELIVERED" && index === activePhaseIndex && order.progress < 100;
            return <div className={completed ? "phase-card phase-complete" : active ? "phase-card phase-active" : "phase-card"} key={phase.id}>
              <span className="phase-index">{completed ? "✓" : String(index + 1).padStart(2, "0")}</span>
              <span>{phase.label}</span><small>{completed ? "Complete" : active ? "In progress" : "Upcoming"}</small>
            </div>;
          })}
        </div>
        <div className="tracker-stats">
          <div><span>Scan tier</span><b>{order.tier}</b></div><div><span>Wallet type</span><b>{order.walletType}</b></div>
          <div><span>Simulated quote</span><b>{formatUsd(order.quoteAmountCents)}</b></div><div><span>Findings</span><b>{order.findingCount}</b></div>
        </div>
        {order.status === "AWAITING_PAYMENT" && <div className="action-panel payment-panel">
          <div><b>Simulated payment required</b><p>This authorizes a demo-only payment in about 300 ms. No card details are collected and no money is moved.</p></div>
          <button className="button button-primary" disabled={busy !== null} onClick={pay} type="button">{busy === "pay" ? "Processing simulation…" : `Pay ${formatUsd(order.quoteAmountCents)} (simulated)`}</button>
        </div>}
        {cancelable.includes(order.status) && <div className="action-panel">
          <div><b>Need to stop this case?</b><p>You can cancel before the scan begins.</p></div>
          <button className="button button-secondary" disabled={busy !== null} onClick={cancel} type="button">{busy === "cancel" ? "Cancelling…" : "Cancel case"}</button>
        </div>}
        {order.status === "DELIVERED" && <div className="action-panel delivered-panel">
          <div><b>Your synthetic report is ready</b><p>Review the generated training data or download a standalone copy.</p></div>
          <div className="button-row">
            <Link className="button button-primary" href={`/orders/${order.id}/report`}>View report</Link>
            <a className="button button-secondary" href={`/api/orders/${order.id}/report/download`}>Download HTML</a>
            <a className="button button-secondary" href={`/api/orders/${order.id}/report/download?format=json`}>Download JSON</a>
          </div>
        </div>}
        {message && <p className="form-success" role="status">{message}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>
      {order.findings.length > 0 && <section className="content-card">
        <div className="card-heading"><div><h2>Synthetic findings preview</h2><p>These are generated sample records, not real wallet discoveries.</p></div><Link className="inline-link" href={`/orders/${order.id}/report`}>Full report →</Link></div>
        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Network</th><th>Synthetic identifier</th><th>Amount</th><th>Illustrative USD</th><th>Score</th><th>Label</th></tr></thead>
          <tbody>{order.findings.map((item) => <tr key={item.id}>
            <td>{item.network}</td><td className="mono">{item.syntheticIdentifier}</td><td>{item.assetSymbol} {item.nativeBalance}</td>
            <td>{formatUsd(item.balanceUsdCents)}</td><td>{item.recoverabilityScore}/100</td><td>{item.status}</td>
          </tr>)}</tbody>
        </table></div>
      </section>}
      <section className="content-card">
        <div className="card-heading"><div><h2>Case timeline</h2><p>Timestamped state and phase changes visible to the customer.</p></div><span className="step-count">{order.events.length} EVENTS</span></div>
        {order.events.length === 0 ? <p className="muted-copy">No case events yet.</p> : <ol className="event-timeline">
          {order.events.map((event) => <li key={event.id}>
            <span className={event.type === "PHASE" ? "event-symbol event-phase" : "event-symbol"} />
            <div><b>{event.message}</b><small>{new Date(event.createdAt).toLocaleString("en-US")}</small></div>
            <span className="event-type">{event.type === "PHASE" ? "SCAN PHASE" : "CASE UPDATE"}</span>
          </li>)}
        </ol>}
      </section>
    </div>
  );
}
