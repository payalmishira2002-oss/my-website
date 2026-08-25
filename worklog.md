# The Editorial — Publishing Platform Worklog

This is the shared worklog for the multi-sector publishing platform build.

---
Task ID: 1
Agent: main (orchestrator)
Task: Architecture + Phase 1 foundation (schema, lib, seed, layout, core components)

Work Log:
- Designed and documented the full architecture (adapted to Prisma+SQLite+NextAuth stack).
- Authored complete Prisma schema: User, Profile, Author, Category (self-ref), Tag, Article,
  ArticleTag, Comment (self-ref threads), Like, Bookmark, Report, Media, Notification,
  SiteSettings (singleton), AuditLog, Account, Session, VerificationToken — with indexes.
- Built foundation lib: roles.ts (workflow state machine + transitions), auth.ts (NextAuth
  credentials + bcrypt + JWT role refresh), session.ts (requireAuth/requireRole + Api variants),
  slug.ts, reading-time.ts, validations.ts (Zod schemas + parseInput helper), seo.ts
  (buildMetadata + getSiteSettings cache + formatters), markdown.ts (custom renderer +
  extractToc), json.ts (safe parse for String JSON columns), upload.ts (MIME+size validation),
  audit.ts (audit log + notify helpers).
- Wrote seed script with 10 categories (incl. Startups as child of Business), 6 users
  (admin/editor/3 authors/1 reader), 16 tags, 12 realistic articles (10 published, 1 draft,
  1 submitted). Seeded successfully.
- Built root layout with Playfair Display (serif) + Source Sans 3 + JetBrains Mono fonts,
  Providers (SessionProvider + ThemeProvider), editorial emerald-green theme in globals.css,
  sticky header with trending bar, footer with sectors/legal links.
- Built shared components: SiteHeader (desktop nav + user dropdown), MobileNav (Sheet),
  TrendingBar (marquee), SiteFooter, BreadcrumbNav, ArticleCard (4 variants: default,
  compact, horizontal, featured).
- Built data-access layer lib/queries.ts with all public + dashboard query functions.
- Installed bcryptjs.

Stage Summary:
- DB schema synced, seed data live, NextAuth route active at /api/auth/[nextauth].
- Foundation ready for parallel frontend + API + dashboard + SEO work.
- Key reusable exports: `db` (@/lib/db), `getSession/getCurrentUser/requireRole`
  (@/lib/session), query helpers (@/lib/queries), `buildMetadata` + `getSiteSettings`
  (@/lib/seo), `renderMarkdown`/`extractToc` (@/lib/markdown), `ArticleCard`,
  `BreadcrumbNav`, `SiteHeader`, `SiteFooter`.
- Seed logins: admin@editorial.test/admin1234 (ADMIN), editor@editorial.test/editor1234
  (EDITOR), ananya@editorial.test/author1234 (AUTHOR), reader@editorial.test/reader1234 (USER).

---
Task ID: 3
Agent: API builder
Task: Build all API route handlers

Work Log:
- src/app/api/auth/register/route.ts — POST register new USER (bcrypt + Profile, uniqueness checks)
- src/app/api/articles/route.ts — GET list (filters) / POST create (AUTHOR+, auto-creates Author profile, slug + readingTime + contentHtml cache, JSON-stringify takeaways/faq/sources)
- src/app/api/articles/[id]/route.ts — GET (owner/editor gated) / PATCH (owner if DRAFT/REJECTED, editor+ otherwise; re-caches contentHtml + readingTime; replaces tags) / DELETE (owner if DRAFT, admin always)
- src/app/api/articles/[id]/status/route.ts — PATCH workflow transitions; AUTHOR can submit/reject-to-draft; EDITOR+ otherwise; ADMIN bypasses state machine; on APPROVE/REJECT/PUBLISH notifies author via `notify()` and audits
- src/app/api/articles/[id]/comments/route.ts — GET public approved comment tree (nested children) / POST add comment (PENDING for first-time, APPROVED for AUTHOR+, supports parentId)
- src/app/api/comments/[id]/route.ts — DELETE (own or moderator) / PATCH moderate (EDITOR+); transactionally adjusts article.commentCount
- src/app/api/articles/[id]/like/route.ts — POST toggle like with transactional likeCount sync
- src/app/api/articles/[id]/bookmark/route.ts — POST toggle bookmark
- src/app/api/bookmarks/route.ts — GET current user's bookmarked articles with relations
- src/app/api/articles/[id]/report/route.ts — POST create report (auth)
- src/app/api/reports/route.ts — GET list reports (EDITOR+, filter by status)
- src/app/api/reports/[id]/route.ts — PATCH update status + handledBy (EDITOR+)
- src/app/api/categories/route.ts — GET (public active; ?all=true for admin) / POST create (ADMIN, unique slug)
- src/app/api/categories/[id]/route.ts — PATCH / DELETE (ADMIN; blocks delete if has articles or children)
- src/app/api/tags/route.ts — GET list with article count / POST create (ADMIN)
- src/app/api/tags/[id]/route.ts — PATCH / DELETE (ADMIN)
- src/app/api/media/upload/route.ts — POST FormData upload (AUTHOR+); saveUpload + Media record
- src/app/api/admin/users/route.ts — GET list with role/status/q filters (ADMIN)
- src/app/api/admin/users/[id]/route.ts — PATCH role/status/profile (ADMIN); auto-creates Author profile on promotion; audits + notifies
- src/app/api/admin/articles/route.ts — GET all articles with filters + counts (EDITOR+)
- src/app/api/admin/stats/route.ts — GET dashboard stats + articles-per-category + recent signups + articles-per-status + top authors (ADMIN)
- src/app/api/admin/settings/route.ts — GET (sanitized public / full admin) / PATCH (ADMIN, upsert singleton)
- src/app/api/admin/audit/route.ts — GET paginated audit logs with user info (ADMIN)
- src/app/api/admin/notifications/route.ts — GET current user's notifications + unreadCount / PATCH mark-all-read (auth)
- src/app/api/search/route.ts — GET ?q=&type=articles|authors&page= (uses searchArticles/searchAuthors from queries)

Stage Summary:
- 25 API route files created, all returning unified `{ ok, data?, error?, errors? }` JSON shape.
- Server-side authorization is the source of truth everywhere (requireAuthApi / requireRoleApi + ownership checks).
- article.contentHtml + readingTime are re-cached on every content change.
- JSON-string columns (takeaways/faq/sources/socialLinks) stored via JSON.stringify; frontend uses parseJson helper.
- Transactions used for like/comment/likeCount/commentCount updates to keep denormalized counts consistent.
- Prisma P2002 → HTTP 409, all routes return 500 on unexpected errors.
- All state changes produce AuditLog entries; status transitions to APPROVED/REJECTED/PUBLISHED also notify the author.
- `bun run lint` clean (0 errors, 0 warnings). Smoke-tested: /api/categories, /api/tags, /api/search, /api/auth/register (all return expected shape and codes).
- See /agent-ctx/3-api-builder.md for the per-endpoint contract and frontend gotchas.

---
Task ID: 5
Agent: SEO builder
Task: Build SEO infrastructure (sitemap, robots, JSON-LD, 404, error pages)

Work Log:
- src/lib/seo.ts (extended) — appended articleUrl(), categoryUrl(), authorUrl() URL builders (existing exports untouched)
- src/app/sitemap.ts — Next 16 sitemap() returning MetadataRoute.Sitemap; includes homepage (1.0), 8 static legal/info pages (0.3), top-level categories (0.8), subcategories (0.7), all PUBLISHED articles with lastModified=updatedAt (0.7), active author profiles (0.6)
- src/app/robots.ts — Next 16 robots(); allows / for *, disallows /dashboard, /dashboard/*, /editor, /editor/*, /admin, /admin/*, /login, /register, /api, /bookmarks; advertises sitemap + host
- src/components/seo/_helpers.ts — cleanLd() (strips null/undefined/empty) + renderLdScript() (escapes < to \u003c)
- src/components/seo/json-ld-website.tsx — JsonLdWebsite + buildWebsiteLd(); Organization + WebSite @graph with SearchAction; reads SiteSettings + parses socialLinks
- src/components/seo/json-ld-article.tsx — JsonLdArticle + buildArticleLd(); Article schema (headline, image abs, dates, author Person, publisher @id, mainEntityOfPage)
- src/components/seo/json-ld-breadcrumb.tsx — JsonLdBreadcrumb + buildBreadcrumbLd(); items: {label, href}[]; null if empty
- src/components/seo/json-ld-person.tsx — JsonLdPerson + buildPersonLd(); parses Author/User socialLinks into sameAs; falls back through displayName → user.name
- src/components/seo/json-ld-faq.tsx — JsonLdFaq + buildFaqLd(); FAQPage; renders nothing if array empty
- src/components/seo/json-ld-collection.tsx — JsonLdCollection + buildCollectionLd(); ItemList for category/search/tag pages
- src/components/seo/index.ts — barrel re-export
- src/app/not-found.tsx — branded 404 with big serif "404", "This page drifted off the front page." message, search/home/sectors links, noindex metadata
- src/app/forbidden.tsx — 403 with lock icon, "You don't have access to this section.", dashboard + home links, noindex
- src/app/error.tsx — client error boundary; "500" serif, friendly message, Try again reset button + home link, surfaces error.digest, logs to console
- src/app/loading.tsx — branded loading skeleton (hero + featured row + 6-card grid) using existing Skeleton component
- Removed public/robots.txt — was conflicting with app/robots.ts route (Next 16 throws "conflicting public file and page file")

Stage Summary:
- bun run lint clean (0 errors, 0 warnings).
- Verified live: GET /sitemap.xml → 200 (well-formed XML with all expected URL types + priorities), GET /robots.txt → 200 (correct User-Agent/Disallow/Host/Sitemap), GET /non-existent → 404 with branded page.
- JSON-LD components are server components (no "use client"), each exports both a component (renders <script type="application/ld+json">) and a build*Ld() helper returning the raw object so multiple schemas can be embedded in one @graph.
- All helpers safely handle missing data — cleanLd strips null/undefined/empty-string/empty-array before JSON.stringify, so no "image": null leaks into structured data.
- socialLinks (JSON string on Author/User/SiteSettings) is always parsed inside try/catch.
- Downstream agents: drop <JsonLdWebsite/> in layout (once), <JsonLdArticle/> + <JsonLdBreadcrumb/> on article pages, <JsonLdCollection/> on category/search/tag pages, <JsonLdPerson/> on author profiles.
- Gotcha: removing public/robots.txt is required — Next 16 refuses to serve app/robots.ts while the static file exists. The static file is gone; do not re-add it.
- See /agent-ctx/5-seo-builder.md for full per-file details and usage notes.

---
Task ID: 6
Agent: main (orchestrator)
Task: Public frontend + dashboards + bug fixes + QA verification

Work Log:
- Built public frontend: homepage (hero, featured, trending, latest, category sections,
  popular authors, explore sectors, newsletter), catch-all article/category route
  ([...slug]) supporting /category, /parent/child, /category/article, /parent/child/article,
  author profile page, tag page, search page (client-side with tabs + pagination),
  legal pages (about, contact, privacy, terms, cookie, editorial-policy, write-for-us),
  auth pages (login, register) with demo account hints.
- Built engagement components: ArticleActions (like/bookmark/share/report dialog),
  CommentsSection (nested replies, pending moderation), ReadingProgress bar,
  TableOfContents (IntersectionObserver active heading), EngagementTracker,
  NewsletterForm.
- Built dashboard foundation: (dashboard) route group layout, DashboardShell with
  role-aware sidebar (DashboardSidebar), mobile Sheet menu, StatCard + PageHeader helpers.
- Built author area: dashboard home (stats, recent articles, bookmarks, become-contributor
  CTA for plain users), articles list (status tabs, delete), article editor (markdown
  with live preview, autosave, tags, takeaways/FAQ/sources accordions, image upload,
  SEO fields, submit-for-review), profile editor (user + author fields), bookmarks page.
- Built editor area: editor desk (queue stats, review queue), editor review page
  (full article render + sidebar with workflow actions: start review, approve, publish,
  schedule, reject with reason).
- Built admin area: admin overview (8 stat cards, articles-per-category bars, top
  authors, recent signups, quick actions), users manager (role/status dropdowns),
  categories manager (tree view, create/edit dialog, delete with guard), tags manager,
  articles manager (filters, feature/trending/editor-pick toggles, delete), settings
  form, audit log table, reports manager.
- Created 2 new APIs: /api/profile (PATCH user + author), /api/articles/[id]/flags
  (PATCH editorial flags).
- Fixed critical bugs found during agent-browser QA:
  1. JsonLdBreadcrumb crashed when a crumb had no href (current page) — made href
     optional and conditionally include `item` URL.
  2. NextAuth route folder was [nextauth] (single segment) instead of [...nextauth]
     (catch-all) — renamed so NextAuth receives the action array it expects.
     This was causing 400 "This action with HTTP GET is not supported" on all
     /api/auth/* endpoints.
  3. JsonLdPerson prop mismatch — author page passed `author` but component expected
     `person`. Fixed prop name.
- Set NEXTAUTH_URL + NEXTAUTH_SECRET in .env (was missing, caused warnings).

QA Verification (agent-browser):
- Homepage renders: hero, featured, trending, latest, category sections, authors, footer ✓
- Article page (/startups/...) renders with TOC, takeaways, sources, FAQ, related, comments ✓
- Category page (/technology) renders with breadcrumb, hero, grid ✓
- Author page (/author/ananya) renders with stats, articles, sectors ✓
- Search (/search?q=startups) returns 1 result, tabs work ✓
- 404 page renders branded "drifted off the front page" ✓
- Login flow: admin@editorial.test → /dashboard redirect ✓
- Admin panel: 7 users, 12 articles, 10 published, 1 pending, articles-per-category chart ✓
- Editor desk: review queue shows submitted article ✓
- Article editor: title/excerpt/content/category fill + Save draft → "Draft saved" toast ✓
- Draft appears in /dashboard/articles list under DRAFT(1) tab ✓
- Mobile view: hamburger menu button present ✓
- sitemap.xml + robots.txt serve correctly ✓
- Lint: 0 errors, 0 warnings ✓

Stage Summary:
- Full publishing platform is live and interactive end-to-end.
- Auth (4 roles), article workflow (DRAFT→SUBMITTED→REVIEW→APPROVED→PUBLISHED),
  comments, likes, bookmarks, reports, admin management, SEO infra all functional.
- Seed logins: admin@editorial.test/admin1234, editor@editorial.test/editor1234,
  ananya@editorial.test/author1234, reader@editorial.test/reader1234.
- No remaining runtime errors in browser console after fixes.
