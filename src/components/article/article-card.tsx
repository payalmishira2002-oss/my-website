import Link from "next/link";
import Image from "next/image";
import { Clock, Eye } from "lucide-react";
import { formatDateTime, formatNumber } from "@/lib/seo";
import type { ArticleWithRelations } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";

export function ArticleCard({
  article,
  variant = "default",
}: {
  article: ArticleWithRelations;
  variant?: "default" | "compact" | "horizontal" | "featured";
}) {
  const href = `/${article.category.slug}/${article.slug}`;
  const author = article.author;

  if (variant === "compact") {
    return (
      <Link href={href} className="group block">
        <article className="flex gap-3">
          {article.featuredImage ? (
            <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
              <Image src={article.featuredImage} alt={article.title} fill className="object-cover" sizes="80px" />
            </div>
          ) : (
            <div className="grid h-16 w-20 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
              <span className="font-serif text-xl font-bold">{article.category.name[0]}</span>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary transition-colors">
              {article.title}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {author?.displayName} · {formatRelative(article.publishedAt)}
            </p>
          </div>
        </article>
      </Link>
    );
  }

  if (variant === "horizontal") {
    return (
      <Link href={href} className="group block">
        <article className="flex flex-col gap-4 sm:flex-row">
          {article.featuredImage ? (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-muted sm:w-64 shrink-0">
              <Image src={article.featuredImage} alt={article.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" sizes="(max-width: 640px) 100vw, 256px" />
            </div>
          ) : (
            <div className="grid aspect-[16/10] w-full place-items-center rounded-lg bg-gradient-to-br from-primary/15 to-accent sm:w-64 shrink-0">
              <span className="font-serif text-3xl font-bold text-primary/70">{article.category.name[0]}</span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <Badge variant="secondary" className="mb-2 text-xs">{article.category.name}</Badge>
            <h3 className="font-serif text-lg font-bold leading-tight group-hover:text-primary transition-colors line-clamp-2">
              {article.title}
            </h3>
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{article.excerpt}</p>
            <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="font-medium">{author?.displayName}</span>
              <span>·</span>
              <span>{formatDateTime(article.publishedAt)}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {article.readingTime}m</span>
            </div>
          </div>
        </article>
      </Link>
    );
  }

  if (variant === "featured") {
    return (
      <Link href={href} className="group relative block overflow-hidden rounded-xl bg-card lift">
        {article.featuredImage ? (
          <div className="relative aspect-[16/10] sm:aspect-[16/9] overflow-hidden">
            <Image src={article.featuredImage} alt={article.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 768px) 100vw, 50vw" priority />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          </div>
        ) : (
          <div className="relative aspect-[16/10] sm:aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary/30 via-accent to-secondary">
            <div className="absolute inset-0 grid place-items-center">
              <span className="font-serif text-6xl font-bold text-white/40">{article.category.name[0]}</span>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-2">
            <Badge className="bg-primary text-primary-foreground">{article.category.name}</Badge>
            {article.isTrending && <Badge variant="destructive">Trending</Badge>}
          </div>
          <h2 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-white leading-tight line-clamp-2">
            {article.title}
          </h2>
          <p className="mt-2 text-sm text-white/80 line-clamp-2 hidden sm:block">{article.excerpt}</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-white/70">
            <span className="font-medium text-white/90">{author?.displayName}</span>
            <span>·</span>
            <span>{formatDateTime(article.publishedAt)}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {article.readingTime}m read</span>
          </div>
        </div>
      </Link>
    );
  }

  // default
  return (
    <Link href={href} className="group block overflow-hidden rounded-xl border border-border bg-card lift hover:shadow-lg">
      {article.featuredImage ? (
        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
          <Image src={article.featuredImage} alt={article.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
        </div>
      ) : (
        <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary/15 to-accent">
          <div className="absolute inset-0 grid place-items-center">
            <span className="font-serif text-5xl font-bold text-primary/60">{article.category.name[0]}</span>
          </div>
        </div>
      )}
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="secondary" className="text-xs">{article.category.name}</Badge>
          {article.isEditorPick && <Badge variant="outline" className="text-xs">Editor's pick</Badge>}
        </div>
        <h3 className="font-serif text-base sm:text-lg font-bold leading-snug group-hover:text-primary transition-colors line-clamp-2">
          {article.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{article.excerpt}</p>
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium text-foreground/80">{author?.displayName}</span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {article.readingTime}m</span>
            <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {formatNumber(article.viewCount)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function formatRelative(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const day = Math.floor(diff / 86400000);
  if (day < 1) return "today";
  if (day < 2) return "yesterday";
  if (day < 7) return `${day}d ago`;
  return formatDateTime(d);
}
