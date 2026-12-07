import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>CRS<span className="brand-period">.</span></span>
          <span className="brand-subtitle">SIMULATION STUDIO</span>
        </Link>
        <div className="eyebrow">CREATE YOUR WORKSPACE</div>
        <h1>Start a CRS account</h1>
        <p className="auth-lede">Create an account to explore the simulated case-processing workflow.</p>
        <AuthForm mode="register" />
        <p className="auth-switch">Already registered? <Link href="/login">Sign in</Link></p>
        <p className="auth-footnote">Do not enter seed phrases, private keys, wallet passwords or exchange credentials. They are never needed by CRS.</p>
      </section>
    </main>
  );
}
