"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      router.replace("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return <button className="text-button" disabled={busy} onClick={signOut} type="button">{busy ? "Signing out…" : "Sign out"}</button>;
}
