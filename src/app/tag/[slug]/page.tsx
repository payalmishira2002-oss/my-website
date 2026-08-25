import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTagBySlug, getPublishedArticles } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";
import { ArticleCard } from "@/components/article/article-card";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) return buildMetadata({ title: "Tag not found", noindex: true });
  return buildMetadata({
    title: `#${tag.name}`,
    description: tag.description || `Articles tagged with ${tag.name}.`,
    path: `/tag/${tag.slug}`,
  });
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) notFound();
  const articles = await getPublishedArticles({ tagId: tag.id, take: 24 });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
      <BreadcrumbNav items={[{ label: "Tags" }, { label: `#${tag.name}` }]} />
      <header className="mt-6 border-b border-border pb-6">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">#{tag.name}</h1>
        {tag.description && <p className="mt-2 text-muted-foreground">{tag.description}</p>}
        <p className="mt-2 text-sm text-muted-foreground">{articles.length} articles</p>
      </header>
      {articles.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
        </div>
      ) : (
        <p className="mt-12 text-center text-muted-foreground py-12">No articles with this tag yet.</p>
      )}
    </div>
  );
}
