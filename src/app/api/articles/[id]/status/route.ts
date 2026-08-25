import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuthApi } from "@/lib/session";
import { canTransition, hasRole, type ArticleStatus } from "@/lib/roles";
import { audit, notify } from "@/lib/audit";

const statusTransitionSchema = z.object({
  status: z.enum(["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "REJECTED"]),
  rejectedReason: z.string().max(1000).optional().or(z.literal("")),
  scheduledAt: z.string().datetime().optional().or(z.literal("")),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthApi();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }

    const article = await db.article.findUnique({
      where: { id: params.id },
      include: { author: true },
    });
    if (!article) {
      return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

    const parsed = statusTransitionSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!errors[key]) errors[key] = issue.message;
      }
      return NextResponse.json({ ok: false, error: "Validation failed", errors }, { status: 400 });
    }

    const from = article.status as ArticleStatus;
    const to = parsed.data.status as ArticleStatus;
    const isOwner = article.author.userId === user.id;
    const isEditor = hasRole(user.role, "EDITOR");
    const isAdmin = hasRole(user.role, "ADMIN");

    // Authorization matrix:
    // - AUTHOR (owner): can submit (DRAFT -> SUBMITTED), can move REJECTED -> DRAFT or REJECTED -> SUBMITTED.
    // - EDITOR+: can transition per state machine, EXCEPT they cannot directly publish others' DRAFTs
    //   (they first need SUBMITTED). However, per task spec, EDITOR+ can move to UNDER_REVIEW/APPROVED/REJECTED/SCHEDULED/PUBLISHED.
    // - ADMIN: bypass state machine (full control).
    if (!isOwner && !isEditor && !isAdmin) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    // Author restrictions: only DRAFT->SUBMITTED and REJECTED->{DRAFT,SUBMITTED}
    if (!isEditor && !isAdmin) {
      const authorAllowed =
        (from === "DRAFT" && to === "SUBMITTED") ||
        (from === "REJECTED" && (to === "DRAFT" || to === "SUBMITTED"));
      if (!authorAllowed) {
        return NextResponse.json({ ok: false, error: "Authors can only submit drafts or resubmit rejected articles" }, { status: 403 });
      }
    }

    // Validate transition (skip for admin)
    if (!isAdmin && !canTransition(from, to)) {
      return NextResponse.json(
        { ok: false, error: `Invalid status transition: ${from} -> ${to}` },
        { status: 400 }
      );
    }

    // Build update payload
    const update: any = { status: to };

    if (to === "PUBLISHED") {
      // If scheduledAt provided and in the future, keep it as scheduledAt and publish at that time? Spec says: set publishedAt = now() (or scheduledAt if scheduled).
      if (parsed.data.scheduledAt) {
        const scheduled = new Date(parsed.data.scheduledAt);
        update.scheduledAt = scheduled;
        update.publishedAt = scheduled;
      } else {
        update.publishedAt = new Date();
        update.scheduledAt = null;
      }
      update.rejectedReason = null;
    } else if (to === "SCHEDULED") {
      if (parsed.data.scheduledAt) {
        update.scheduledAt = new Date(parsed.data.scheduledAt);
      }
      update.rejectedReason = null;
    } else if (to === "REJECTED") {
      update.rejectedReason = parsed.data.rejectedReason?.trim() || "Article did not meet editorial standards.";
      update.scheduledAt = null;
    } else if (to === "APPROVED") {
      update.rejectedReason = null;
    } else if (to === "DRAFT") {
      // returning to draft — clear scheduling + rejection
      update.rejectedReason = null;
      update.scheduledAt = null;
    }

    const updated = await db.article.update({
      where: { id: article.id },
      data: update,
      include: { author: true, category: true, tags: { include: { tag: true } } },
    });

    // Audit + notifications
    await audit(user.id, `ARTICLE_STATUS_${to}`, "ARTICLE", article.id, {
      from,
      to,
      title: article.title,
      rejectedReason: update.rejectedReason || undefined,
    });

    // Notify author on APPROVE or REJECT
    if (to === "APPROVED") {
      await notify(
        article.author.userId,
        "ARTICLE_APPROVED",
        "Article approved",
        `Your article "${article.title}" has been approved and is ready to publish.`,
        `/dashboard/articles`
      );
    } else if (to === "REJECTED") {
      await notify(
        article.author.userId,
        "ARTICLE_REJECTED",
        "Article needs revisions",
        `Your article "${article.title}" was sent back for revisions. Reason: ${update.rejectedReason || "N/A"}`,
        `/dashboard/articles`
      );
    } else if (to === "PUBLISHED") {
      await notify(
        article.author.userId,
        "ARTICLE_PUBLISHED",
        "Article published",
        `Your article "${article.title}" is now live.`,
        `/articles/${article.slug}`
      );
    }

    return NextResponse.json({ ok: true, data: updated });
  } catch (err) {
    console.error("[article status PATCH] error:", err);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}
