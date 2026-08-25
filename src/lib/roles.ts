export type Role = "USER" | "AUTHOR" | "EDITOR" | "ADMIN";

export type ArticleStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "SCHEDULED"
  | "PUBLISHED"
  | "REJECTED";

export type CommentStatus = "PENDING" | "APPROVED" | "REJECTED" | "SPAM";
export type ReportReason =
  | "SPAM"
  | "INCORRECT_INFO"
  | "COPYRIGHT"
  | "OFFENSIVE"
  | "OTHER";
export type ReportStatus = "OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED";

export const ROLE_HIERARCHY: Record<Role, number> = {
  USER: 0,
  AUTHOR: 1,
  EDITOR: 2,
  ADMIN: 3,
};

export function hasRole(userRole: string | undefined | null, required: Role): boolean {
  if (!userRole) return false;
  return (ROLE_HIERARCHY[userRole as Role] ?? -1) >= ROLE_HIERARCHY[required];
}

export function roleAtLeast(userRole: string | undefined | null, required: Role): boolean {
  return hasRole(userRole, required);
}

export const ARTICLE_STATUSES: ArticleStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "REJECTED",
];

export const ARTICLE_STATUS_META: Record<
  ArticleStatus,
  { label: string; color: string; description: string }
> = {
  DRAFT: { label: "Draft", color: "bg-slate-100 text-slate-700 border-slate-200", description: "Author is still editing" },
  SUBMITTED: { label: "Submitted", color: "bg-amber-100 text-amber-800 border-amber-200", description: "Waiting for editor review" },
  UNDER_REVIEW: { label: "Under Review", color: "bg-blue-100 text-blue-800 border-blue-200", description: "Editor is reviewing" },
  APPROVED: { label: "Approved", color: "bg-emerald-100 text-emerald-800 border-emerald-200", description: "Approved, pending publish" },
  SCHEDULED: { label: "Scheduled", color: "bg-violet-100 text-violet-800 border-violet-200", description: "Scheduled for publication" },
  PUBLISHED: { label: "Published", color: "bg-green-600 text-white border-green-700", description: "Live and publicly accessible" },
  REJECTED: { label: "Rejected", color: "bg-red-100 text-red-800 border-red-200", description: "Sent back to author" },
};

// Map of allowed status transitions to enforce the workflow state machine.
export const ALLOWED_TRANSITIONS: Record<ArticleStatus, ArticleStatus[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED", "SUBMITTED"],
  APPROVED: ["SCHEDULED", "PUBLISHED"],
  SCHEDULED: ["PUBLISHED", "APPROVED"],
  PUBLISHED: ["DRAFT", "REJECTED"],
  REJECTED: ["DRAFT", "SUBMITTED"],
};

export function canTransition(from: ArticleStatus, to: ArticleStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
