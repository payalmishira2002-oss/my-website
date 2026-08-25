import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description: "How The Editorial collects, uses and protects your data.",
  path: "/privacy-policy",
});

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      <BreadcrumbNav items={[{ label: "Privacy Policy" }]} />
      <h1 className="mt-6 font-serif text-4xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
      <div className="mt-6 space-y-6 leading-relaxed text-muted-foreground">
        <p>This privacy policy describes how The Editorial (&quot;we&quot;, &quot;us&quot;) collects, uses and protects information you provide when using our website.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Information we collect</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Account information: name, email address, username.</li>
          <li>Content you create: articles, comments, profile information.</li>
          <li>Usage data: pages visited, articles read, engagement metrics.</li>
        </ul>
        <h2 className="font-serif text-2xl font-bold text-foreground">How we use information</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>To provide and improve our publishing platform.</li>
          <li>To communicate with you about your account and submissions.</li>
          <li>To understand how readers engage with our content.</li>
        </ul>
        <h2 className="font-serif text-2xl font-bold text-foreground">Your rights</h2>
        <p>You may request access to, correction of, or deletion of your personal data by contacting us. We do not sell your personal information.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Cookies</h2>
        <p>We use essential cookies for authentication. See our <a href="/cookie-policy" className="text-primary hover:underline">cookie policy</a> for details.</p>
        <p>This is a template policy. Replace with reviewed legal text before launch.</p>
      </div>
    </div>
  );
}
