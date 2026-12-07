import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { NotificationList } from "@/components/notifications/notification-list";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, title: true, body: true, readAt: true, createdAt: true }
  });

  return <div className="page-stack narrow-page">
    <section className="page-heading-row"><div><div className="eyebrow">CUSTOMER UPDATES</div><h1>Notifications</h1><p>System messages for your simulated cases and reports.</p></div></section>
    <section className="content-card">
      <NotificationList initialItems={notifications.map((item) => ({
        ...item, readAt: item.readAt?.toISOString() ?? null, createdAt: item.createdAt.toISOString()
      }))} />
    </section>
  </div>;
}
