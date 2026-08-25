import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { UsersManager } from "@/components/dashboard/users-manager";

export const metadata = { title: "Users", robots: { index: false, follow: false } };

export default async function AdminUsersPage() {
  const user = await requireRole("ADMIN");
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, username: true, role: true, status: true, image: true, createdAt: true },
  });

  return (
    <>
      <PageHeader title="Users" description={`${users.length} total users`} />
      <UsersManager users={users} />
    </>
  );
}
