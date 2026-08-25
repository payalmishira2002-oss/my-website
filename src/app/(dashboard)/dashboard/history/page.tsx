import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/dashboard/ui-bits";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, History, Eye } from "lucide-react";
import { formatDateTime } from "@/lib/seo";
import { TimeAgo } from "@/components/layout/time-ago";

export const metadata = { title: "Reading History", robots: { index: false, follow: false } };

export default async function HistoryPage() {
  const user = await requireAuth();

  const events = await db.viewEvent.findMany({
    where: { userId: user.id },
    include: {
      article: {
        include: {
          author: true,
          category: true,
        },
      },
    },
    orderBy: { viewedAt: "desc" },
    take: 30,
  });

  return (
    <>
      <PageHeader
        title="Reading History"
        description={events.length === 0 ? "Articles you read will appear here." : `${events.length} recent article${events.length === 1 ? "" : "s"}`}
      />

      {events.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <History className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground mb-2">You haven&apos;t read any articles yet.</p>
            <Link href="/" className="text-primary font-medium hover:underline">Browse articles</Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {events.map((ev) => {
            const a = ev.article;
            if (!a) return null;
            return (
              <Link
                key={ev.id}
                href={`/${a.category.slug}/${a.slug}`}
                className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 lift hover:border-primary/30"
              >
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-primary/15 to-accent">
                  <span className="font-serif text-xl font-bold text-primary/70">
                    {a.category.name[0]}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif font-bold leading-snug group-hover:text-primary line-clamp-1">
                    {a.title}
                  </h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="font-medium">{a.author.displayName}</span>
                    <span>·</span>
                    <span>{a.category.name}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {a.readingTime}m
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {a.viewCount}
                    </span>
                  </div>
                </div>
                <div className="hidden sm:flex flex-col items-end shrink-0">
                  <span className="text-xs font-medium text-muted-foreground">Read</span>
                  <TimeAgo date={ev.viewedAt} className="text-xs text-muted-foreground/70" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
