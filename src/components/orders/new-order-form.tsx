"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { calculateQuoteCents, formatUsd, type ScanTier, type WalletType } from "@/domain/pricing";

type IncidentType = "LOST_SEED_PHRASE" | "LOST_PRIVATE_KEY" | "FORGOTTEN_PASSWORD" | "WRONG_ADDRESS" | "EXCHANGE_FAILURE" | "OTHER";
const incidents: { value: IncidentType; label: string }[] = [
  { value: "LOST_SEED_PHRASE", label: "Lost recovery phrase (do not enter it)" },
  { value: "LOST_PRIVATE_KEY", label: "Lost private key (do not enter it)" },
  { value: "FORGOTTEN_PASSWORD", label: "Forgotten wallet password" },
  { value: "WRONG_ADDRESS", label: "Sent assets to the wrong address" },
  { value: "EXCHANGE_FAILURE", label: "Exchange or custody provider failure" },
  { value: "OTHER", label: "Other incident" }
];

export function NewOrderForm({ defaultEmail }: { defaultEmail: string }) {
  const router = useRouter();
  const [subjectName, setSubjectName] = useState("");
  const [contactEmail, setContactEmail] = useState(defaultEmail);
  const [walletType, setWalletType] = useState<WalletType>("BTC");
  const [lastKnownAddress, setLastKnownAddress] = useState("");
  const [incidentType, setIncidentType] = useState<IncidentType>("OTHER");
  const [incidentDate, setIncidentDate] = useState("");
  const [tier, setTier] = useState<ScanTier>("STANDARD");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const quote = useMemo(() => calculateQuoteCents(tier, walletType), [tier, walletType]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ subjectName, contactEmail, walletType, lastKnownAddress, incidentType, incidentDate, tier, notes, consent })
      });
      const result = await response.json() as { error?: string; order?: { id: string } };
      if (!response.ok || !result.order) {
        setError(result.error ?? "We could not create the case. Please check the details and try again.");
        return;
      }
      router.push(`/orders/${result.order.id}`);
      router.refresh();
    } catch {
      setError("We could not reach CRS. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="order-form" onSubmit={submit}>
      <div className="form-grid">
        <label className="form-field"><span>Case subject name</span><input required minLength={2} maxLength={80} value={subjectName} onChange={(e) => setSubjectName(e.target.value)} /></label>
        <label className="form-field"><span>Contact email</span><input type="email" required maxLength={254} value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} /></label>
        <label className="form-field"><span>Wallet / chain type</span><select value={walletType} onChange={(e) => setWalletType(e.target.value as WalletType)}>
          <option value="BTC">Bitcoin (BTC)</option><option value="ETH">Ethereum (ETH)</option><option value="SOL">Solana (SOL)</option><option value="MULTI">Multiple chains</option>
        </select></label>
        <label className="form-field"><span>Incident type</span><select value={incidentType} onChange={(e) => setIncidentType(e.target.value as IncidentType)}>
          {incidents.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
        </select></label>
        <label className="form-field form-full"><span>Last known public wallet address <em>Optional</em></span>
          <input maxLength={200} value={lastKnownAddress} onChange={(e) => setLastKnownAddress(e.target.value)} placeholder="Optional public address only" />
          <small>Never enter a seed phrase, private key, wallet password or exchange login. CRS does not connect to wallets or query blockchains.</small>
        </label>
        <label className="form-field"><span>Incident date <em>Optional</em></span><input type="date" value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} /></label>
        <label className="form-field"><span>Scan tier</span><select value={tier} onChange={(e) => setTier(e.target.value as ScanTier)}>
          <option value="BASIC">Basic · $29</option><option value="STANDARD">Standard · $79</option><option value="DEEP">Deep · $199</option>
        </select></label>
        <label className="form-field form-full"><span>Case notes <em>Optional</em></span>
          <textarea rows={4} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe the incident. Do not include passwords, recovery phrases or private keys." />
          <small>{notes.length} / 2,000 characters</small>
        </label>
      </div>
      <div className="quote-panel">
        <div><span className="quote-kicker">SIMULATED QUOTE</span><strong>{formatUsd(quote)}</strong><small>{walletType === "MULTI" ? "Includes the 1.35 multi-chain multiplier." : "Fixed single-chain demonstration price."}</small></div>
        <div className="quote-detail"><span>Tier</span><b>{tier}</b><span>Duration</span><b>About 60 seconds</b></div>
      </div>
      <label className="consent-row"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
        <span>I understand CRS is a simulation only. All findings, balances and scores are synthetic; no blockchain is queried and no cryptocurrency is recovered.</span>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary" disabled={submitting || !consent} type="submit">{submitting ? "Creating case…" : "Create case and view quote"}</button>
    </form>
  );
}
