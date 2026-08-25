import { requireAuth } from "@/lib/session";
import { db } from "@/lib/db";
import { ProfileForm } from "@/components/dashboard/profile-form";

export const metadata = { title: "Profile", robots: { index: false, follow: false } };

export default async function ProfilePage() {
  const user = await requireAuth();
  const [fullUser, author] = await Promise.all([
    db.user.findUnique({ where: { id: user.id } }),
    db.author.findUnique({ where: { userId: user.id } }),
  ]);

  return <ProfileForm user={fullUser!} author={author} />;
}
