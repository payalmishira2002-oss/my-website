import { requireAuth } from "@/lib/session";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuth();
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
