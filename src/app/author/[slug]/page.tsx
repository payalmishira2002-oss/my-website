import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAuthorWithStats, getPublishedArticles } from "@/lib/queries";
import { buildMetadata, formatNumber, SITE_URL } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { ArticleCard } from "@/components/article/article-card";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FollowButton } from "@/components/article/follow-button";
import { JsonLdPerson } from "@/components/seo";
import { parseJson } from "@/lib/json";
import { FileText, Eye, Heart, Globe, Twitter, Linkedin, Users } from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const author = await getAuthorWithStats(slug);
  if (!author) return buildMetadata({ title: "Author not found", noindex: true });
  return buildMetadata({
    title: author.displayName,
    description: author.bio?.slice(0, 160) || `Articles by ${author.displayName}.`,
    path: `/author/${author.slug}`,
    image: author.profileImage || undefined,
    type: "website",
  });
}

export default async function AuthorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const author = await getAuthorWithStats(slug);
  if (!author) notFound();

  const articles = await getPublishedArticles({ authorId: author.id, take: 12, orderBy: "newest" });
  const social = parseJson<Record<string, string>>(author.socialLinks, {});

  // Follow state for the current user
  const currentUser = await getCurrentUser();
  const [followerCount, isFollowing] = await Promise.all([
    db.follow.count({ where: { authorId: author.id } }),
    currentUser
      ? db.follow
          .findUnique({ where: { followerId_authorId: { followerId: currentUser.id, authorId: author.id } } })
          .then((f) => !!f)
      : Promise.resolve(false),
  ]);
  const isOwnProfile = currentUser?.id === author.userId;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
      <JsonLdPerson person={author} />
      <BreadcrumbNav items={[{ label: "Authors" }, { label: author.displayName }]} />

      {/* Header */}
      <header className="mt-6 border-b border-border pb-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <Avatar className="h-24 w-24 shrink-0">
            <AvatarImage src={author.profileImage || undefined} alt={author.displayName} />
            <AvatarFallback className="bg-primary/10 text-primary font-serif text-3xl font-bold">
              {author.displayName.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <Badge variant="secondary" className="mb-2">Contributor</Badge>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">{author.displayName}</h1>
            {author.bio && <p className="mt-3 max-w-2xl text-lg text-muted-foreground leading-relaxed">{author.bio}</p>}
            {author.expertise && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {author.expertise.split(",").map((e) => (
                  <Badge key={e} variant="outline" className="text-xs">{e.trim()}</Badge>
                ))}
              </div>
            )}
            {/* Social + Follow */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {social.website && (
                <a href={social.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
                  <Globe className="h-4 w-4" /> Website
                </a>
              )}
              {social.twitter && (
                <a href={social.twitter} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
                  <Twitter className="h-4 w-4" /> Twitter
                </a>
              )}
              {social.linkedin && (
                <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
                  <Linkedin className="h-4 w-4" /> LinkedIn
                </a>
              )}
              {!isOwnProfile && (
                <div className="ml-auto">
                  <FollowButton
                    authorId={author.id}
                    authorSlug={author.slug}
                    initialFollowing={isFollowing}
                    initialFollowerCount={followerCount}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-3 gap-4 sm:max-w-md">
          <Stat icon={<FileText className="h-4 w-4" />} value={author.articleCount} label="Articles" />
          <Stat icon={<Eye className="h-4 w-4" />} value={author.totalViews} label="Total reads" />
          <Stat icon={<Users className="h-4 w-4" />} value={followerCount} label="Followers" />
        </div>
      </header>

      {/* Articles */}
      {articles.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-serif text-2xl font-bold mb-6">Latest from {author.displayName}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      ) : (
        <p className="mt-12 text-center text-muted-foreground py-12">{author.displayName} hasn't published any articles yet.</p>
      )}

      {/* Sectors covered */}
      {author.categories.length > 0 && (
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="font-serif text-xl font-bold mb-4">Sectors covered</h2>
          <div className="flex flex-wrap gap-2">
            {author.categories.map((c) => (
              <Link key={c.id} href={`/${c.slug}`}>
                <Badge variant="outline" className="cursor-pointer hover:bg-accent text-sm py-1.5">{c.name}</Badge>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 text-center">
      <div className="mx-auto mb-1 grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-primary">{icon}</div>
      <p className="font-serif text-2xl font-bold">{formatNumber(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
