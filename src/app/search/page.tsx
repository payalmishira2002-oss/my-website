import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { SearchView } from "@/components/search/search-view";
import { getActiveCategories } from "@/lib/queries";

export const metadata: Metadata = buildMetadata({
  title: "Search",
  description: "Search articles, authors and topics across The Editorial.",
  path: "/search",
  noindex: true,
});

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; page?: string; categoryId?: string; sort?: string; maxReadingTime?: string }>;
}) {
  const sp = await searchParams;
  const categories = await getActiveCategories();
  return (
    <SearchView
      initialQuery={sp.q || ""}
      initialType={(sp.type as "articles" | "authors") || "articles"}
      initialPage={parseInt(sp.page || "1", 10)}
      initialCategoryId={sp.categoryId || ""}
      initialSort={(sp.sort as "newest" | "oldest" | "popular") || "newest"}
      initialMaxReadingTime={sp.maxReadingTime || ""}
      categories={categories}
    />
  );
}
