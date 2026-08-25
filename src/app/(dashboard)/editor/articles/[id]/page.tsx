import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { parseJson } from "@/lib/json";
import { calculateReadingTime } from "@/lib/reading-time";
import { ARTICLE_STATUS_META, canTransition, type ArticleStatus } from "@/lib/roles";
import { formatDateTime } from "@/lib/seo";
import { EditorReviewActions } from "@/components/dashboard/editor-review-actions";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Eye, FileText, Calendar, Lightbulb, BookOpen } from "lucide-react";

export const metadata = { title: "Editor Review", robots: { index: false, follow: false } };

export default async function EditorReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("EDITOR");

  const article = await db.article.findUnique({
    where: { id },
    include: { author: { include: { user: true } }, category: true, tags: { include: { tag: true } } },
  });
  if (!article) notFound();

  const contentHtml = renderMarkdown(article.content);
  const takeaways = parseJson<string[]>(article.takeaways, []);
  const faq = parseJson<{ q: string; a: string }[]>(article.faq, []);
  const sources = parseJson<{ title: string; url?: string }[]>(article.sources, []);
  const wordCount = article.content.trim().split(/\s+/).length;
  const readingTime = calculateReadingTime(article.content);
  const statusMeta = ARTICLE_STATUS_META[article.status as ArticleStatus];

  const allowedTargets = (Object.keys(ARTICLE_STATUS_META) as ArticleStatus[]).filter((t) =>
    canTransition(article.status as ArticleStatus, t)
  );

  return (
    <div className="space-y-4">
      <BreadcrumbNav items={[{ label: "Editor Desk", href: "/editor" }, { label: article.title.slice(0, 40) + (article.title.length > 40 ? "…" : "") }]} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Article */}
        <div className="min-w-0 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">{article.category.name}</Badge>
              <Badge variant="outline" className={statusMeta?.color}>{statusMeta?.label}</Badge>
            </div>
            <h1 className="font-serif text-3xl font-bold tracking-tight">{article.title}</h1>
            {article.excerpt && <p className="mt-2 text-lg text-muted-foreground">{article.excerpt}</p>}
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="prose-editorial max-w-none" dangerouslySetInnerHTML={{ __html: contentHtml }} />
            </CardContent>
          </Card>

          {takeaways.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="font-serif text-base flex items-center gap-2"><Lightbulb className="h-4 w-4 text-primary" /> Key takeaways</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-sm">
                  {takeaways.map((t, i) => <li key={i} className="flex gap-2"><span className="font-bold text-primary/50">{i + 1}.</span><span>{t}</span></li>)}
                </ul>
              </CardContent>
            </Card>
          )}

          {faq.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="font-serif text-base">FAQ</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {faq.map((f, i) => (
                  <div key={i}>
                    <p className="font-medium text-sm">{f.q}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{f.a}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {sources.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="font-serif text-base flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" /> Sources</CardTitle></CardHeader>
              <CardContent>
                <ol className="space-y-1 text-sm">
                  {sources.map((s, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-bold text-muted-foreground">{i + 1}.</span>
                      {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{s.title}</a> : <span>{s.title}</span>}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="font-serif text-base">Author</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Link href={`/author/${article.author.slug}`} className="flex items-center gap-3 group">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={article.author.profileImage || undefined} alt={article.author.displayName} />
                  <AvatarFallback className="bg-primary/10 text-primary font-serif font-bold">{article.author.displayName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-medium group-hover:text-primary truncate">{article.author.displayName}</p>
                  <p className="text-xs text-muted-foreground">{article.author.expertise || "Contributor"}</p>
                </div>
              </Link>
              {article.rejectedReason && (
                <div className="rounded-md bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                  <p className="font-semibold mb-1">Previous rejection:</p>
                  <p>{article.rejectedReason}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="font-serif text-base">Details</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Status</span><Badge variant="outline" className={statusMeta?.color}>{statusMeta?.label}</Badge></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Words</span><span className="font-medium">{wordCount}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Read</span><span className="font-medium">{readingTime}m</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" /> Created</span><span className="font-medium">{formatDateTime(article.createdAt)}</span></div>
              {article.publishedAt && <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><FileText className="h-3 w-3" /> Published</span><span className="font-medium">{formatDateTime(article.publishedAt)}</span></div>}
            </CardContent>
          </Card>

          {article.seoTitle || article.seoDescription ? (
            <Card>
              <CardHeader><CardTitle className="font-serif text-base">SEO</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {article.seoTitle && <div><span className="text-xs text-muted-foreground">Title</span><p className="font-medium">{article.seoTitle}</p></div>}
                {article.seoDescription && <div><span className="text-xs text-muted-foreground">Description</span><p className="text-muted-foreground">{article.seoDescription}</p></div>}
              </CardContent>
            </Card>
          ) : null}

          {/* Actions */}
          <EditorReviewActions articleId={article.id} status={article.status} allowedTargets={allowedTargets} />
        </aside>
      </div>
    </div>
  );
}
