"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

/**
 * Tracks that the user viewed this article (for reading history).
 * Fires a POST to /api/articles/[id]/view once on mount, only if the
 * user is logged in. Deduplicated server-side via a unique constraint.
 */
export function ArticleEngagementTracker({ articleId }: { articleId: string }) {
  const { data: session } = useSession();

  useEffect(() => {
    if (!session) return;
    // Fire-and-forget; deduplicated server-side.
    fetch(`/api/articles/${articleId}/view`, { method: "POST" }).catch(() => {});
  }, [articleId, session]);

  return null;
}
