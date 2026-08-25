# Task 5 — SEO builder work record

## Files created / modified

### Modified
- `src/lib/seo.ts` — appended `articleUrl()`, `categoryUrl()`, `authorUrl()` URL builders. Existing exports untouched.

### Created
- `src/app/sitemap.ts` — Next 16 `sitemap()` returning `MetadataRoute.Sitemap`. Pulls
  homepage, 8 static legal/info pages, top-level categories (priority 0.8),
  subcategories (priority 0.7), published articles (priority 0.7, lastModified =
  updatedAt), active author profiles (priority 0.6). All URLs built from `SITE_URL`.
- `src/app/robots.ts` — Next 16 `robots()` returning `MetadataRoute.Robots`. Allows `/`
  for `*`, disallows `/dashboard`, `/dashboard/*`, `/editor`, `/editor/*`, `/admin`,
  `/admin/*`, `/login`, `/register`, `/api`, `/bookmarks`. Points to `${SITE_URL}/sitemap.xml`
  and advertises the host.
- `src/components/seo/_helpers.ts` — `cleanLd()` (strips null/undefined/empty values so
  JSON-LD never contains `"image": null`) and `renderLdScript()` (escapes `<` to `\u003c`
  to prevent `</script>` injection).
- `src/components/seo/json-ld-website.tsx` — `JsonLdWebsite` server component +
  `buildWebsiteLd()` helper. Renders an Organization + WebSite `@graph` (with
  `potentialAction` SearchAction targeting `/search?q={search_term_string}`).
  Pulls `siteName` / `siteDescription` / `logo` / `socialLinks` from SiteSettings
  (parses the socialLinks JSON string defensively).
- `src/components/seo/json-ld-article.tsx` — `JsonLdArticle` + `buildArticleLd()`.
  Renders Article schema from a minimal article shape (`ArticleLdInput`). Includes
  headline, description, image (absolute), datePublished, dateModified, author Person,
  publisher Organization (referenced by `@id`), mainEntityOfPage. Relative images are
  prefixed with `SITE_URL`.
- `src/components/seo/json-ld-breadcrumb.tsx` — `JsonLdBreadcrumb` +
  `buildBreadcrumbLd()`. Takes `items: {label, href}[]`. Renders nothing if empty.
- `src/components/seo/json-ld-person.tsx` — `JsonLdPerson` + `buildPersonLd()`.
  Parses Author.socialLinks (or User.socialLinks) into a `sameAs` array. Falls back
  through author.displayName → user.name. Includes the user's `website` in sameAs.
- `src/components/seo/json-ld-faq.tsx` — `JsonLdFaq` + `buildFaqLd()`. Takes
  `faq: {q, a}[]`. Renders nothing if empty (Google requires ≥1 Q&A pair).
- `src/components/seo/json-ld-collection.tsx` — `JsonLdCollection` +
  `buildCollectionLd()`. Renders an ItemList of articles with positions. Used on
  category landing pages, search results, tag pages.
- `src/components/seo/index.ts` — barrel export.
- `src/app/not-found.tsx` — branded 404 page. Big serif "404" in primary green, message
  "This page drifted off the front page.", search link + home + sectors. `noindex` metadata.
  Reads categories from `getActiveCategories()` so the sectors list is always live.
- `src/app/forbidden.tsx` — 403 page with lock icon, "You don't have access to this
  section.", links to dashboard + home. `noindex`.
- `src/app/error.tsx` — client error boundary. Big "500", friendly message, "Try again"
  reset button + home link. Shows `error.digest` reference if present. Logs to console.
- `src/app/loading.tsx` — branded loading skeleton matching the homepage layout (hero +
  featured row + 6-card grid). Uses the existing `Skeleton` ui component.

### Removed
- `public/robots.txt` — was conflicting with the dynamic `app/robots.ts` route (Next 16
  throws "conflicting public file and page file" at runtime). Now served from `robots()`.

## Verification

- `bun run lint` — clean (0 errors, 0 warnings).
- `GET /sitemap.xml` → 200, well-formed XML, includes all expected URL types with
  correct priorities and lastModified dates.
- `GET /robots.txt` → 200, correct `User-Agent: *` + Allow/Disallow rules + Host + Sitemap.
- `GET /non-existent-path` → 404 with branded page.

## Usage notes for downstream agents

- Drop `<JsonLdWebsite />` into the root layout (or just the homepage) once — it renders
  the Organization + WebSite graph.
- On every article page: `<JsonLdArticle article={article} />` + `<JsonLdBreadcrumb items={…} />`.
  If the article has `faq`, also `<JsonLdFaq faq={parsed} />`.
- On category / tag / search pages: `<JsonLdCollection articles={list} name="..." listUrl="..." />`.
- On author profile pages: `<JsonLdPerson person={author} />` + `<JsonLdCollection articles={authorArticles} />`.
- The `build*Ld()` helpers return plain objects, so multiple schemas can be combined into
  a single `@graph` if you want to reduce script tags — the components already render one
  script each, which is also fine.
- All helpers are safe to call with partial data (null fields are stripped before stringify).
