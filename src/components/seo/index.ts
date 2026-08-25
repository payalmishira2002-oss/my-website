// Barrel export for all JSON-LD components.
// Each module exports both:
//   - a server component (renders the <script> tag)              e.g. JsonLdArticle
//   - a helper returning the raw JSON-LD object                  e.g. buildArticleLd
// Use the helpers when you need to embed multiple schemas in a single @graph.

export { JsonLdWebsite, buildWebsiteLd } from "./json-ld-website";
export { JsonLdArticle, buildArticleLd, type ArticleLdInput } from "./json-ld-article";
export { JsonLdBreadcrumb, buildBreadcrumbLd, type BreadcrumbItem } from "./json-ld-breadcrumb";
export { JsonLdPerson, buildPersonLd } from "./json-ld-person";
export { JsonLdFaq, buildFaqLd, type FaqItem } from "./json-ld-faq";
export { JsonLdCollection, buildCollectionLd } from "./json-ld-collection";
