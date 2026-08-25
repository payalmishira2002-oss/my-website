"use client";

import { useEffect } from "react";

// Tracks that the user engaged with this article (scroll depth).
// MVP: fire-and-forget beacon; can be extended to analytics.
export function ArticleEngagementTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    let maxScroll = 0;
    function onScroll() {
      const article = document.getElementById("article-body");
      if (!article) return;
      const rect = article.getBoundingClientRect();
      const total = rect.height;
      const scrolled = Math.min(total, Math.max(0, -rect.top + window.innerHeight));
      maxScroll = Math.max(maxScroll, (scrolled / total) * 100);
    }
    const interval = setInterval(() => {
      // could POST engagement here to /api/articles/[id]/engagement
    }, 10000);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearInterval(interval);
    };
  }, [articleId]);
  return null;
}
