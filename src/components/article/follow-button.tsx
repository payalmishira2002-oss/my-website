"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { UserPlus, UserCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function FollowButton({
  authorId,
  authorSlug,
  initialFollowing,
  initialFollowerCount,
}: {
  authorId: string;
  authorSlug: string;
  initialFollowing: boolean;
  initialFollowerCount: number;
}) {
  const { data: session } = useSession();
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialFollowerCount);
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  if (!session) {
    return (
      <Button asChild variant="outline" size="sm">
        <a href={`/login?callbackUrl=/author/${authorSlug}`}>
          <UserPlus className="mr-2 h-4 w-4" /> Sign in to follow
        </a>
      </Button>
    );
  }

  async function toggle() {
    setLoading(true);
    const prev = { following, count };
    // Optimistic update
    setFollowing((v) => !v);
    setCount((c) => c + (following ? -1 : 1));
    try {
      const res = await fetch(`/api/authors/${authorId}/follow`, { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setFollowing(data.data.following);
        setCount(data.data.followerCount);
        toast.success(data.data.following ? "Following" : "Unfollowed");
      } else {
        // Revert
        setFollowing(prev.following);
        setCount(prev.count);
        toast.error(data.error || "Could not update");
      }
    } catch {
      setFollowing(prev.following);
      setCount(prev.count);
      toast.error("Could not update");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant={following ? "secondary" : "default"}
      size="sm"
      onClick={toggle}
      disabled={loading}
      className="gap-1.5"
      aria-pressed={following}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : following ? (
        <UserCheck className="h-4 w-4" />
      ) : (
        <UserPlus className="h-4 w-4" />
      )}
      <span>{following ? "Following" : "Follow"}</span>
      {count > 0 && (
        <span className="ml-1 rounded-full bg-background/20 px-1.5 py-0.5 text-xs">
          {count}
        </span>
      )}
    </Button>
  );
}
