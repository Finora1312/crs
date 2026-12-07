import { CANONICAL_SIMULATION_DISCLAIMER } from "@/domain/disclaimer";
import { calculateQuoteCents, formatUsd, SCAN_TIERS, type ScanTier } from "@/domain/pricing";

const plans: Record<ScanTier, { title: string; detail: string }> = {
  BASIC: { title: "Basic", detail: "A focused, single-chain workflow demonstration." },
  STANDARD: { title: "Standard", detail: "More stages and a broader synthetic case review." },
  DEEP: { title: "Deep", detail: "The most extensive demonstration workflow." }
};


const phases = [
  "Chain index snapshot",
  "Address derivation sweep",
  "Ledger reconciliation",
  "Cluster and heuristic matching",
  "Balance verification",
  "Recoverability scoring",
  "Report assembly"
];

export default function HomePage() {
  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="CRS home">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>CRS<span className="brand-period">.</span></span>
          <span className="brand-subtitle">SIMULATION STUDIO</span>
        </a>
        <nav className="topnav" aria-label="Primary navigation">
          <a href="#process">How it works</a>
          <a href="#plans">Scan tiers</a>
          <a className="nav-cta" href="#notice">Simulation notice</a>
        </nav>
      </header>

      <section className="hero container" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot" /> WORKFLOW SIMULATOR · V1</div>
          <h1>A clearer view of your <span>digital asset incident.</span></h1>
          <p className="hero-lede">
            Walk through a complete case-processing journey — from incident intake and quote
            to a phased scan simulation and a structured findings report.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#process">Explore the workflow <span aria-hidden="true">↗</span></a>
            <a className="button button-secondary" href="#notice">Read the simulation notice</a>
          </div>
          <div className="hero-footnote"><span className="mini-shield" aria-hidden="true">✓</span> No wallet connection. No blockchain queries. Synthetic data only.</div>
        </div>

        <div className="preview-card" aria-label="Illustrative scan workflow preview">
          <div className="preview-topline">
            <div>
              <div className="preview-kicker">ILLUSTRATIVE WORKFLOW PREVIEW</div>
              <div className="preview-id">CRS-SIM-82A1</div>
            </div>
            <span className="preview-status"><span className="pulse-dot" /> SIMULATED</span>
          </div>
          <div className="preview-metrics">
            <div><span>CASE STATUS</span><strong>Scanning</strong></div>
            <div><span>PROGRESS</span><strong>72%</strong></div>
            <div><span>DATA SOURCE</span><strong>Synthetic</strong></div>
          </div>
          <div className="progress-track"><span /></div>
          <div className="phase-label">CURRENT STAGE <strong>Cluster and heuristic matching</strong></div>
          <div className="phase-list">
            {phases.map((phase, index) => (
              <div className={index < 4 ? "phase-row phase-done" : "phase-row"} key={phase}>
                <span className="phase-icon" aria-hidden="true">{index < 4 ? "✓" : String(index + 1).padStart(2, "0")}</span>
                <span>{phase}</span>
                <span className="phase-state">{index < 4 ? "Complete" : index === 4 ? "Next" : "Queued"}</span>
              </div>
            ))}
          </div>
          <div className="preview-bottom"><span>DEMO DATA</span><span>NOT A REAL SCAN</span></div>
        </div>
      </section>

      <section className="trust-strip" aria-label="Simulation facts">
        <div className="container trust-grid">
          <div><strong>7</strong><span>phased stages</span></div>
          <div><strong>3</strong><span>fixed scan tiers</span></div>
          <div><strong>100%</strong><span>synthetic output</span></div>
          <div><strong>0</strong><span>blockchain connections</span></div>
        </div>
      </section>

      <section className="section container" id="process">
        <div className="section-heading">
          <div className="eyebrow">THE CASE JOURNEY</div>
          <h2>One complete workflow, from first details to final report.</h2>
          <p>CRS demonstrates the operational steps a case-processing team would move through, with every result clearly marked as fictional.</p>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-number">01</span>
            <h3>Describe the incident</h3>
            <p>Enter a case summary, choose the affected wallet type and select a scan tier. Sensitive wallet secrets are never requested.</p>
          </article>
          <article className="feature-card">
            <span className="feature-number">02</span>
            <h3>Follow the scan stages</h3>
            <p>Watch seven named phases progress through a persistent simulated case pipeline, with a customer timeline and an operations audit trail.</p>
          </article>
          <article className="feature-card">
            <span className="feature-number">03</span>
            <h3>Review a synthetic report</h3>
            <p>Inspect generated sample findings and download a report that carries the simulation notice in every format.</p>
          </article>
        </div>
      </section>

      <section className="section tiers-section" id="plans">
        <div className="container">
          <div className="section-heading">
            <div className="eyebrow">FIXED DEMO PRICING</div>
            <h2>Three tiers for the demonstration journey.</h2>
            <p>Prices are shown for a single-chain case. Multi-chain cases use the approved 1.35 multiplier.</p>
          </div>
          <div className="tier-grid">
            {SCAN_TIERS.map((tier) => (
              <article className={tier === "STANDARD" ? "tier-card tier-featured" : "tier-card"} key={tier}>
                {tier === "STANDARD" && <span className="tier-tag">POPULAR DEMO</span>}
                <div className="tier-name">{plans[tier].title}</div>
                <div className="tier-price">{formatUsd(calculateQuoteCents(tier, "BTC"))}<span> / case</span></div>
                <p>{plans[tier].detail}</p>
                <div className="tier-rule">Single-chain demonstration</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="disclaimer-section container" id="notice">
        <div className="disclaimer-icon" aria-hidden="true">i</div>
        <div>
          <div className="eyebrow">IMPORTANT SIMULATION NOTICE</div>
          <h2>This is a training simulator, not a recovery service.</h2>
          <p>{CANONICAL_SIMULATION_DISCLAIMER}</p>
        </div>
      </section>

      <footer className="footer container">
        <a className="brand footer-brand" href="#top"><span className="brand-mark" aria-hidden="true">C</span><span>CRS<span className="brand-period">.</span></span></a>
        <span>Crypto Recovery Scan Simulator · Demonstration and training only</span>
      </footer>
    </main>
  );
}
