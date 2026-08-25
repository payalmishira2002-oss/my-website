import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PenLine, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = buildMetadata({
  title: "Write for Us",
  description: "Contribute to The Editorial. We accept pitches from practitioners and writers.",
  path: "/write-for-us",
});

export default function WriteForUsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      <BreadcrumbNav items={[{ label: "Write for us" }]} />
      <div className="mt-6 rounded-2xl bg-gradient-to-br from-primary/10 via-accent to-secondary p-8 sm:p-10">
        <div className="flex items-center gap-2 text-primary">
          <PenLine className="h-6 w-6" />
          <span className="text-sm font-semibold uppercase tracking-wider">For contributors</span>
        </div>
        <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-bold tracking-tight">Write for The Editorial</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          We publish practitioners — founders, engineers, analysts, researchers and writers — on the
          topics they actually work on.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/register">Start writing</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/editorial-policy">Read our standards</Link>
          </Button>
        </div>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {[
          ["What we look for", "Original reporting, clear argument, real sources. We favor depth over breadth."],
          ["The review process", "Every submission is read by an editor. We approve, request changes or reject with feedback."],
          ["Topics we cover", "Business, finance, technology, career, science, lifestyle and more. See our sectors."],
          ["What we don't publish", "Press releases, AI-generated content farms, undisclosed promotions."],
        ].map(([title, desc]) => (
          <div key={title} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <h2 className="font-serif text-lg font-bold">{title}</h2>
            </div>
            <p className="text-sm text-muted-foreground">{desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-xl border border-border bg-secondary/30 p-6">
        <h2 className="font-serif text-xl font-bold">How to pitch</h2>
        <ol className="mt-3 list-decimal pl-6 space-y-2 text-sm text-muted-foreground">
          <li>Create a free account.</li>
          <li>An editor will review your account and promote it to <strong className="text-foreground">Author</strong> role.</li>
          <li>Once approved, use the dashboard to draft and submit articles.</li>
          <li>Track status in your dashboard. Editors will leave feedback if revisions are needed.</li>
        </ol>
      </div>
    </div>
  );
}
