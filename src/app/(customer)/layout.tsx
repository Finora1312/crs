import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { CustomerShell } from "@/components/layout/customer-shell";

export default async function CustomerLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const unreadCount = await prisma.notification.count({ where: { userId: user.id, readAt: null } });
  return <CustomerShell user={user} unreadCount={unreadCount}>{children}</CustomerShell>;
}
