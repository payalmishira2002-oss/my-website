import type { Metadata } from "next";
import Link from "next/link";
import { Search, Home, Compass } from "lucide-react";
import { getActiveCategories } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for has moved or no longer exists.",
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  const categories = await getActiveCategories();
  const top = categories.filter((c) => !c.parentId).slice(0, 6);

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-serif text-[7rem] sm:text-[10rem] font-bold leading-none text-primary">
        404
      </p>
      <h1 className="mt-4 font-serif text-3xl sm:text-4xl font-bold tracking-tight">
        This page drifted off the front page.
      </h1>
      <p className="mt-4 max-w-xl text-base text-muted-foreground">
        The story you were looking for may have been moved, renamed, or
        quietly retired. Try searching, or jump back to familiar ground.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/search"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Search className="h-4 w-4" /> Search the archive
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-5 py-2.5 text-sm font-medium transition-colors hover:bg-secondary"
        >
          <Home className="h-4 w-4" /> Back to homepage
        </Link>
      </div>

      <div className="mt-12 w-full">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Compass className="h-4 w-4" />
          <span className="font-medium uppercase tracking-wider">Sectors</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {top.map((c) => (
            <Link
              key={c.id}
              href={`/${c.slug}`}
              className="rounded-full border border-border bg-background px-4 py-1.5 text-sm text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
