import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

export const metadata: Metadata = buildMetadata({
  title: "Cookie Policy",
  description: "How The Editorial uses cookies.",
  path: "/cookie-policy",
});

export default function CookiePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      <BreadcrumbNav items={[{ label: "Cookie Policy" }]} />
      <h1 className="mt-6 font-serif text-4xl font-bold tracking-tight">Cookie Policy</h1>
      <div className="mt-6 space-y-6 leading-relaxed text-muted-foreground">
        <p>We use cookies to keep you signed in and to understand how the site is used.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Essential cookies</h2>
        <p>These are required for authentication and session management. They cannot be disabled if you want to use an account.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Analytics</h2>
        <p>We may use privacy-respecting analytics to understand aggregate engagement. No personal data is sold.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Managing cookies</h2>
        <p>You can clear cookies in your browser settings at any time. This will sign you out.</p>
      </div>
    </div>
  );
}
