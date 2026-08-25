import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasRole, type Role } from "@/lib/roles";
import { redirect } from "next/navigation";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function getCurrentUser() {
  const session = await getSession();
  return session?.user as
    | { id: string; name?: string | null; email?: string | null; image?: string | null; role: string }
    | undefined;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=" + encodeURIComponent("/dashboard"));
  return user!;
}

export async function requireRole(role: Role) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=" + encodeURIComponent("/" + role.toLowerCase()));
  if (!hasRole(user.role, role)) redirect("/?forbidden=1");
  return user!;
}

// Non-redirecting variant for API routes — returns null if unauthorized.
export async function requireRoleApi(role: Role) {
  const user = await getCurrentUser();
  if (!user || !hasRole(user.role, role)) return null;
  return user;
}

export async function requireAuthApi() {
  const user = await getCurrentUser();
  if (!user) return null;
  return user;
}
