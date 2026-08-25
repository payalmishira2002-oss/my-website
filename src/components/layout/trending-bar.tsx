import { getTrendingArticles } from "@/lib/queries";
import Link from "next/link";

export async function TrendingBar() {
  let trending: { id: string; title: string; slug: string; category: { slug: string } }[] = [];
  try {
    trending = await getTrendingArticles(8);
  } catch {
    trending = [];
  }
  if (trending.length === 0) return null;

  const items = [...trending, ...trending]; // duplicate for seamless marquee

  return (
    <div className="border-b border-border/60 bg-secondary/40 overflow-hidden">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8 py-1.5">
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-primary">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-60 pulse-dot" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
          Trending
        </span>
        <div className="relative flex-1 overflow-hidden">
          <div className="flex w-max animate-marquee gap-6 whitespace-nowrap">
            {items.map((a, i) => (
              <Link
                key={`${a.id}-${i}`}
                href={`/${a.category.slug}/${a.slug}`}
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {a.title}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
