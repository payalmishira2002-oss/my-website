# Task ID: 3 — API builder

## Work summary
Built the complete REST API layer for The Editorial publishing platform. All routes
live under `src/app/api/` and follow the project conventions:

- Import `db` from `@/lib/db`
- Use `requireAuthApi` / `requireRoleApi` for auth (never trust frontend)
- Validate input with Zod schemas from `@/lib/validations` via `parseInput`
- Return `{ ok: true, data }` or `{ ok: false, error, errors? }`
- Top-level try/catch returning 500 on unexpected errors
- Prisma P2002 (unique constraint) → HTTP 409
- `audit()` + `notify()` called for state-changing operations
- `article.contentHtml` is cached (re-rendered whenever content changes via `renderMarkdown`)
- `article.readingTime` recalculated on content change
- `takeaways` / `faq` / `sources` / `socialLinks` stored as `JSON.stringify(...)` strings

## Files created
- `src/app/api/auth/register/route.ts` — POST register new USER with bcrypt + Profile
- `src/app/api/articles/route.ts` — GET list (filters) / POST create (AUTHOR+, auto-creates Author profile if missing)
- `src/app/api/articles/[id]/route.ts` — GET (owner/editor gated) / PATCH (owner if DRAFT/REJECTED, editor+) / DELETE (owner if DRAFT, admin always)
- `src/app/api/articles/[id]/status/route.ts` — PATCH workflow transitions; author limited to submit/resubmit; editor+ otherwise; admin bypasses state machine; approves/rejects notify the author
- `src/app/api/articles/[id]/comments/route.ts` — GET public approved comments tree; POST add comment (PENDING for first-time, APPROVED for AUTHOR+)
- `src/app/api/comments/[id]/route.ts` — DELETE (own or moderator) / PATCH moderate (EDITOR+); adjusts article.commentCount
- `src/app/api/articles/[id]/like/route.ts` — POST toggle like + adjust likeCount (transaction)
- `src/app/api/articles/[id]/bookmark/route.ts` — POST toggle bookmark
- `src/app/api/bookmarks/route.ts` — GET current user's bookmarks with article relations
- `src/app/api/articles/[id]/report/route.ts` — POST create report (auth)
- `src/app/api/reports/route.ts` — GET list reports (EDITOR+, filter by status)
- `src/app/api/reports/[id]/route.ts` — PATCH update status + handledBy (EDITOR+)
- `src/app/api/categories/route.ts` — GET (public active, `?all=true` for admin) / POST create (ADMIN)
- `src/app/api/categories/[id]/route.ts` — PATCH / DELETE (ADMIN; blocks delete if has articles or children)
- `src/app/api/tags/route.ts` — GET list with article count / POST create (ADMIN)
- `src/app/api/tags/[id]/route.ts` — PATCH / DELETE (ADMIN)
- `src/app/api/media/upload/route.ts` — POST FormData upload (AUTHOR+); saves to /public/uploads, creates Media record
- `src/app/api/admin/users/route.ts` — GET list with filters (ADMIN)
- `src/app/api/admin/users/[id]/route.ts` — PATCH role/status/name/username/email (ADMIN); auto-creates Author profile on promotion to AUTHOR; notifies user
- `src/app/api/admin/articles/route.ts` — GET all articles with filters (EDITOR+)
- `src/app/api/admin/stats/route.ts` — GET dashboard stats + articles-per-category + recent signups + articles-per-status + top authors (ADMIN)
- `src/app/api/admin/settings/route.ts` — GET (sanitized public / full admin) / PATCH (ADMIN, upserts singleton)
- `src/app/api/admin/audit/route.ts` — GET paginated audit logs with user info (ADMIN)
- `src/app/api/admin/notifications/route.ts` — GET current user's notifications + unreadCount / PATCH mark-all-read (auth)
- `src/app/api/search/route.ts` — GET ?q=&type=articles|authors&page=

## Lint status
`bun run lint` → clean (0 errors, 0 warnings).

## Smoke tests performed
- GET /api/categories → 200 with seeded categories
- GET /api/tags → 200 with article counts
- GET /api/search?q=test → 200 paginated empty result
- POST /api/articles/123456/like (no auth) → 401 ✓
- POST /api/auth/register with valid body → 201 with new user

## Gotchas for frontend team
- All endpoints return `{ ok: boolean, data?, error?, errors? }`. Check `ok` first.
- Validation errors return `{ ok: false, error: "Validation failed", errors: { fieldName: "message" } }`.
- 409 means duplicate (email / username / slug).
- Articles are created as DRAFT. Use the status endpoint to move through the workflow.
- The status endpoint accepts `{ status, rejectedReason?, scheduledAt? }`. For SCHEDULED/PUBLISHED,
  `scheduledAt` (ISO datetime) sets both `scheduledAt` and `publishedAt`.
- ADMIN bypasses the article status state machine; everyone else must follow `ALLOWED_TRANSITIONS`.
- `commentCount` / `likeCount` are kept in sync via transactions; do not decrement manually.
- The Media upload route expects `multipart/form-data` with a `file` field (plus optional `altText`, `caption`).
- The notifications endpoint is at `/api/admin/notifications` (not `/api/notifications`); it's per-user.
- Site settings GET returns a sanitized subset to non-admins (no internal `id`/`updatedAt`).
- Admin stats endpoint returns: base counts + `articlesPerCategory`, `recentSignups`, `articlesPerStatus`, `topAuthors`.
- Audit log actions follow the pattern `ENTITY_ACTION` (e.g. `ARTICLE_PUBLISHED`, `USER_ROLE_AUTHOR`, `COMMENT_APPROVED`).
- The `comments` GET returns a nested tree (`children: Comment[]`); frontend does not need to re-build it.
- Empty string fields (excerpt, seoTitle, etc.) are normalized to `null` on save — frontend can rely on `null` for absence.
