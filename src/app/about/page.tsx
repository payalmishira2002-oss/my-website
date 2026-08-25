import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

export const metadata: Metadata = buildMetadata({
  title: "About",
  description: "The Editorial is an independent digital publication covering business, finance, technology and more.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      <BreadcrumbNav items={[{ label: "About" }]} />
      <h1 className="mt-6 font-serif text-4xl font-bold tracking-tight">About The Editorial</h1>
      <div className="mt-6 space-y-6 text-lg leading-relaxed text-muted-foreground">
        <p>
          The Editorial is an independent digital publication covering the forces shaping modern
          business, finance, technology, careers and culture. We publish carefully edited,
          people-first journalism for readers who want substance over noise.
        </p>
        <p>
          Our contributors are practitioners — founders, analysts, engineers and writers — who write
          about what they actually do. Every article is reviewed by an editor before it goes live.
        </p>
        <h2 className="font-serif text-2xl font-bold text-foreground">What we believe</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>Write for humans first, search engines second.</li>
          <li>Show your sources. Cite your data.</li>
          <li>Original reporting beats rewritten press releases.</li>
          <li>A transparent editorial process builds trust.</li>
        </ul>
        <h2 className="font-serif text-2xl font-bold text-foreground">How we work</h2>
        <p>
          Articles move through a clear workflow: draft, submission, editorial review, approval and
          publication. Editors can approve, reject or request changes. Our standards are documented
          in our <a href="/editorial-policy" className="text-primary hover:underline">editorial policy</a>.
        </p>
        <p>
          Want to contribute? Read our <a href="/write-for-us" className="text-primary hover:underline">write for us</a> page.
        </p>
      </div>
    </div>
  );
}
