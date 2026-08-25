"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, FileText, User as UserIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArticleCard } from "@/components/article/article-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import type { Category } from "@prisma/client";

type Article = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  readingTime: number;
  viewCount: number;
  publishedAt: Date | null;
  category: { slug: string; name: string };
  author: { displayName: string; slug: string; profileImage: string | null };
};

export function SearchView({
  initialQuery,
  initialType,
  initialPage,
  categories,
}: {
  initialQuery: string;
  initialType: "articles" | "authors";
  initialPage: number;
  categories: (Category & { children: Category[] })[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<"articles" | "authors">(initialType);
  const [page, setPage] = useState(initialPage);
  const [results, setResults] = useState<Article[]>([]);
  const [authors, setAuthors] = useState<{ id: string; displayName: string; slug: string; bio: string | null; profileImage: string | null }[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  async function performSearch(q: string, t: typeof type, p: number) {
    if (!q.trim()) {
      setResults([]);
      setAuthors([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=${t}&page=${p}`);
      const data = await res.json();
      if (data.ok) {
        if (t === "articles") {
          setResults(data.data.results || []);
          setTotal(data.data.total || 0);
          setAuthors([]);
        } else {
          setAuthors(data.data.results || []);
          setTotal(data.data.total || data.data.results?.length || 0);
          setResults([]);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    startTransition(() => {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (type) params.set("type", type);
      params.set("page", "1");
      router.push(`/search?${params.toString()}`);
    });
    performSearch(query, type, 1);
  }

  useEffect(() => {
    if (initialQuery) performSearch(initialQuery, initialType, initialPage);
  }, []);

  function switchType(t: typeof type) {
    setType(t);
    setPage(1);
    performSearch(query, t, 1);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    params.set("type", t);
    params.set("page", "1");
    router.push(`/search?${params.toString()}`);
  }

  function goToPage(p: number) {
    setPage(p);
    performSearch(query, type, p);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    params.set("type", type);
    params.set("page", String(p));
    router.push(`/search?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const topCategories = categories.filter((c) => !c.parentId);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
      <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">Search</h1>
      <p className="mt-2 text-muted-foreground">Find articles, authors and topics across The Editorial.</p>

      <form onSubmit={onSubmit} className="mt-6 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for topics, articles, authors…"
            className="pl-10 h-12 text-base"
            autoFocus
          />
        </div>
        <Button type="submit" size="lg" disabled={loading}>
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Search"}
        </Button>
      </form>

      <div className="mt-4 flex gap-1 border-b border-border">
        <button
          onClick={() => switchType("articles")}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            type === "articles" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="h-4 w-4" /> Articles
        </button>
        <button
          onClick={() => switchType("authors")}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            type === "authors" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <UserIcon className="h-4 w-4" /> Authors
        </button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="py-16 text-center text-muted-foreground">
            <Loader2 className="mx-auto h-8 w-8 animate-spin mb-2" />
            Searching…
          </div>
        ) : query.trim() === "" ? (
          <div className="py-16 text-center">
            <p className="text-muted-foreground mb-6">Try searching for a topic like “AI”, “startups” or “finance”.</p>
            <div className="mx-auto max-w-md">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Browse by sector</p>
              <div className="flex flex-wrap justify-center gap-2">
                {topCategories.map((c) => (
                  <Link key={c.id} href={`/${c.slug}`}>
                    <Button variant="outline" size="sm">{c.name}</Button>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : type === "articles" ? (
          results.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground mb-4">{total} result{total !== 1 ? "s" : ""} for “{query}”</p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((a) => (
                  <ArticleCard key={a.id} article={a as any} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-8 flex justify-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Previous</Button>
                  <span className="px-3 py-1.5 text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>Next</Button>
                </div>
              )}
            </>
          ) : (
            <div className="py-16 text-center text-muted-foreground">
              No articles found for “{query}”. Try a different search term.
            </div>
          )
        ) : authors.length > 0 ? (
          <>
            <p className="text-sm text-muted-foreground mb-4">{authors.length} author{authors.length !== 1 ? "s" : ""} found</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {authors.map((a) => (
                <Link key={a.id} href={`/author/${a.slug}`} className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 lift">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={a.profileImage || undefined} alt={a.displayName} />
                    <AvatarFallback className="bg-primary/10 text-primary font-serif font-bold">{a.displayName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h3 className="font-serif font-bold group-hover:text-primary truncate">{a.displayName}</h3>
                    {a.bio && <p className="text-xs text-muted-foreground line-clamp-2">{a.bio}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <div className="py-16 text-center text-muted-foreground">No authors found for “{query}”.</div>
        )}
      </div>
    </div>
  );
}
