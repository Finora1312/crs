import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { formatUsd } from "@/domain/pricing";
import { StatusBadge } from "@/components/ui/status-badge";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [orders, notifications, totalOrders, activeOrders, deliveredOrders] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20,
      select: { id: true, publicId: true, status: true, tier: true, progress: true, quoteAmountCents: true, createdAt: true }
    }),
    prisma.notification.findMany({
      where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5,
      select: { id: true, title: true, body: true, readAt: true, createdAt: true }
    }),
    prisma.order.count({ where: { userId: user.id } }),
    prisma.order.count({ where: { userId: user.id, status: { in: ["QUEUED", "SCANNING", "ANALYZING"] } } }),
    prisma.order.count({ where: { userId: user.id, status: "DELIVERED" } })
  ]);

  return (
    <div className="page-stack">
      <section className="page-heading-row">
        <div><div className="eyebrow">CUSTOMER WORKSPACE</div><h1>Welcome{user.name ? `, ${user.name.split(" ")[0]}` : ""}</h1><p>Track your simulated cases, review progress and access delivered reports.</p></div>
        <Link className="button button-primary" href="/orders/new">+ Start a new scan</Link>
      </section>
      <section className="metric-grid">
        <article className="metric-card"><span>Total cases</span><strong>{totalOrders}</strong><small>All of your cases</small></article>
        <article className="metric-card"><span>In progress</span><strong>{activeOrders}</strong><small>Queued or scanning</small></article>
        <article className="metric-card"><span>Reports delivered</span><strong>{deliveredOrders}</strong><small>Ready to review</small></article>
      </section>
      <section className="content-card">
        <div className="card-heading"><div><h2>Your cases</h2><p>Latest cases, status and simulated scan progress.</p></div><Link href="/orders/new" className="inline-link">Create a case ↗</Link></div>
        {orders.length === 0 ? <div className="empty-state"><div className="empty-symbol">⌕</div><h3>No cases yet</h3><p>Create a simulated case to explore intake, payment, scan progress and reporting.</p><Link href="/orders/new" className="button button-primary">Create your first case</Link></div> : (
          <div className="table-scroll"><table className="data-table">
            <thead><tr><th>Case</th><th>Status</th><th>Tier</th><th>Progress</th><th>Quote</th><th>Open</th></tr></thead>
            <tbody>{orders.map((order) => <tr key={order.id}>
              <td><b className="mono">{order.publicId}</b><small>{order.createdAt.toLocaleDateString()}</small></td>
              <td><StatusBadge status={order.status} /></td><td>{order.tier}</td>
              <td><div className="mini-progress"><span style={{ width: `${order.progress}%` }} /></div><small>{order.progress}%</small></td>
              <td>{formatUsd(order.quoteAmountCents)}</td><td><Link href={`/orders/${order.id}`} className="inline-link">View case →</Link></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
      <section className="content-card">
        <div className="card-heading"><div><h2>Recent notifications</h2><p>Updates about your simulated cases.</p></div><Link href="/notifications" className="inline-link">All notifications →</Link></div>
        {notifications.length === 0 ? <p className="muted-copy">No notifications yet. Case updates will appear here.</p> : <div className="notification-list">
          {notifications.map((item) => <div className={item.readAt ? "notification-item" : "notification-item notification-unread"} key={item.id}>
            <span className="notification-dot" /><div><b>{item.title}</b><p>{item.body}</p><small>{item.createdAt.toLocaleString()}</small></div>
          </div>)}
        </div>}
      </section>
    </div>
  );
}
