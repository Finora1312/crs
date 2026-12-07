import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>CRS<span className="brand-period">.</span></span>
          <span className="brand-subtitle">SIMULATION STUDIO</span>
        </Link>
        <div className="eyebrow">WELCOME BACK</div>
        <h1>Sign in to CRS</h1>
        <p className="auth-lede">Open your case workspace and continue the simulation journey.</p>
        <AuthForm mode="login" />
        <p className="auth-switch">New to CRS? <Link href="/register">Create an account</Link></p>
        <p className="auth-footnote">CRS is a simulation and training product. No wallet access or real recovery takes place.</p>
      </section>
    </main>
  );
}
