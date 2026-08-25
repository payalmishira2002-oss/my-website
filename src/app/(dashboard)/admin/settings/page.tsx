import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { SettingsForm } from "@/components/dashboard/settings-form";

export const metadata = { title: "Site Settings", robots: { index: false, follow: false } };

export default async function AdminSettingsPage() {
  const user = await requireRole("ADMIN");
  const settings = await db.siteSettings.findUnique({ where: { id: "singleton" } });

  return (
    <>
      <PageHeader title="Site Settings" description="Manage global site configuration." />
      <SettingsForm initial={settings} />
    </>
  );
}
