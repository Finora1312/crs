"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function ProfileForm({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage(""); setBusy(true);
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name })
      });
      const result = await response.json() as { error?: string; user?: { name: string | null } };
      if (!response.ok || !result.user) {
        setError(result.error ?? "We could not update your profile.");
        return;
      }
      setMessage("Your profile has been updated.");
      router.refresh();
    } catch {
      setError("We could not reach CRS. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="order-form" onSubmit={submit}>
    <label className="form-field"><span>Display name</span>
      <input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
    </label>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="form-success" role="status">{message}</p>}
    <button className="button button-primary" disabled={busy || name.trim().length < 2} type="submit">{busy ? "Saving…" : "Save profile"}</button>
  </form>;
}
