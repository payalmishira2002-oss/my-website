import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";
import { Mail } from "lucide-react";
import { getSiteSettings } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description: "Get in touch with The Editorial team.",
  path: "/contact",
});

export default async function ContactPage() {
  const settings = await getSiteSettings();
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      <BreadcrumbNav items={[{ label: "Contact" }]} />
      <h1 className="mt-6 font-serif text-4xl font-bold tracking-tight">Contact us</h1>
      <div className="mt-6 space-y-4 text-lg text-muted-foreground leading-relaxed">
        <p>
          Have a tip, correction or partnership idea? We read every message.
        </p>
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Email us at</p>
              <a href={`mailto:${settings?.contactEmail || "hello@example.com"}`} className="font-medium text-primary hover:underline">
                {settings?.contactEmail || "hello@example.com"}
              </a>
            </div>
          </div>
        </div>
        <p>
          For corrections to published articles, please include the article URL and the specific
          change you believe is needed. Our editors review every correction request.
        </p>
      </div>
    </div>
  );
}
