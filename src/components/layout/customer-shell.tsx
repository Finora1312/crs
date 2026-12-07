import type { ReactNode } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/layout/sign-out-button";

type CustomerUser = { id: string; name: string | null; email: string; role: "CUSTOMER" | "ADMIN" };

export function CustomerShell({ user, unreadCount, children }: {
  user: CustomerUser; unreadCount: number; children: ReactNode;
}) {
  return (
    <div className="customer-app">
      <header className="app-header customer-header">
        <Link href="/dashboard" className="brand">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>CRS<span className="brand-period">.</span></span>
          <span className="brand-subtitle">CUSTOMER WORKSPACE</span>
        </Link>
        <nav className="app-nav" aria-label="Customer navigation">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/orders/new">New scan</Link>
          <Link href="/notifications">Notifications {unreadCount > 0 && <span className="nav-count">{unreadCount}</span>}</Link>
          <Link href="/profile">Profile</Link>
          {user.role === "ADMIN" && <Link className="admin-nav-link" href="/admin">Operations</Link>}
        </nav>
        <div className="app-user">
          <span className="avatar">{(user.name ?? user.email).slice(0, 1).toUpperCase()}</span>
          <span className="user-name">{user.name ?? user.email}</span>
          <SignOutButton />
        </div>
      </header>
      <div className="simulation-strip">
        <strong>SIMULATION ONLY</strong>
        <span>CRS creates synthetic data. No blockchain is queried, no wallet is accessed, and no cryptocurrency is recovered. Never enter seed phrases or private keys.</span>
      </div>
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        <span>CRS · Crypto Recovery Scan Simulator</span>
        <span>Training and demonstration only · Synthetic data</span>
      </footer>
    </div>
  );
}
