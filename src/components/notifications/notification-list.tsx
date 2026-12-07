"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type NotificationItem = {
  id: string; title: string; body: string; readAt: string | null; createdAt: string;
};

export function NotificationList({ initialItems }: { initialItems: NotificationItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [error, setError] = useState("");

  async function markRead(id: string) {
    setError("");
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: "POST", credentials: "same-origin"
      });
      if (!response.ok) {
        setError("We could not update that notification. Please refresh and try again.");
        return;
      }
      setItems((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
      router.refresh();
    } catch {
      setError("We could not reach CRS. Please try again.");
    }
  }

  if (items.length === 0) return <div className="empty-state"><div className="empty-symbol">◎</div><h3>No notifications yet</h3><p>Case updates and report delivery notices will appear here.</p></div>;

  return <div className="notification-list">
    {error && <p className="form-error" role="alert">{error}</p>}
    {items.map((item) => <article className={item.readAt ? "notification-item" : "notification-item notification-unread"} key={item.id}>
      <span className="notification-dot" />
      <div className="notification-body"><b>{item.title}</b><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleString("en-US")}</small></div>
      {!item.readAt ? <button className="text-button" onClick={() => void markRead(item.id)} type="button">Mark read</button> : <span className="read-label">Read</span>}
    </article>)}
  </div>;
}
