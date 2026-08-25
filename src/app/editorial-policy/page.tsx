import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

export const metadata: Metadata = buildMetadata({
  title: "Editorial Policy",
  description: "How The Editorial reviews, edits and publishes content.",
  path: "/editorial-policy",
});

export default function EditorialPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      <BreadcrumbNav items={[{ label: "Editorial Policy" }]} />
      <h1 className="mt-6 font-serif text-4xl font-bold tracking-tight">Editorial Policy</h1>
      <div className="mt-6 space-y-6 leading-relaxed text-muted-foreground">
        <p>Our editorial policy describes how articles are reviewed, edited and published on The Editorial.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Submission workflow</h2>
        <p>Every article moves through a defined state machine:</p>
        <ol className="list-decimal pl-6 space-y-1">
          <li><strong className="text-foreground">Draft</strong> — the author is still writing.</li>
          <li><strong className="text-foreground">Submitted</strong> — the author sends it for review.</li>
          <li><strong className="text-foreground">Under review</strong> — an editor picks it up.</li>
          <li><strong className="text-foreground">Approved</strong> — the editor approves for publication.</li>
          <li><strong className="text-foreground">Scheduled</strong> — publication is scheduled for a future time.</li>
          <li><strong className="text-foreground">Published</strong> — the article is live.</li>
        </ol>
        <p>At any review stage, an editor may reject an article with feedback. The author can revise and resubmit.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">Standards</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Original work only. Cite sources for data and quotes.</li>
          <li>Disclose conflicts of interest.</li>
          <li>No paid placements disguised as editorial content.</li>
          <li>Factual accuracy is checked before publication.</li>
        </ul>
        <h2 className="font-serif text-2xl font-bold text-foreground">Corrections</h2>
        <p>Errors happen. When they do, we correct them promptly and note the update. Readers can report issues via the &quot;Report&quot; button on any article.</p>
        <h2 className="font-serif text-2xl font-bold text-foreground">AI-assisted content</h2>
        <p>Authors may use AI tools to assist drafting. However, AI assistance does not equal automatic publication. All AI-assisted work must be reviewed, fact-checked and approved by a human editor.</p>
      </div>
    </div>
  );
}
