import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

export const metadata: Metadata = buildMetadata({
  title: "Terms of Service",
  description: "The terms governing your use of The Editorial.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      <BreadcrumbNav items={[{ label: "Terms" }]} />
      <h1 className="mt-6 font-serif text-4xl font-bold tracking-tight">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
      <div className="mt-6 space-y-6 leading-relaxed text-muted-foreground">
        <p>By using The Editorial, you agree to these terms.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Acceptable use</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>You agree not to post content that is unlawful, defamatory or infringes others&apos; rights.</li>
          <li>You agree not to spam, harass or impersonate others.</li>
          <li>You retain ownership of content you create and grant us a license to publish it on the platform.</li>
        </ul>
        <h2 className="font-serif text-2xl font-bold text-foreground">Editorial discretion</h2>
        <p>Editors may approve, reject or remove content at their discretion to maintain quality and adherence to our <a href="/editorial-policy" className="text-primary hover:underline">editorial policy</a>.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Liability</h2>
        <p>The platform is provided &quot;as is&quot;. We are not liable for damages arising from use of the service.</p>
        <p>This is a template. Replace with reviewed legal text before launch.</p>
      </div>
    </div>
  );
}
