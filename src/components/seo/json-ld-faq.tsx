import { renderLdScript, type JsonLd } from "./_helpers";

export type FaqItem = {
  q: string;
  a: string;
};

/**
 * Build the raw FAQPage JSON-LD object.
 */
export function buildFaqLd(faq: FaqItem[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

/**
 * Server component that renders FAQPage JSON-LD.
 * Renders nothing if the faq array is empty — Google requires at least one
 * Q&A pair for the rich result, and emitting an empty FAQPage would be a
 * structured-data error.
 */
export function JsonLdFaq({ faq }: { faq: FaqItem[] }) {
  if (!faq || faq.length === 0) return null;
  const data = buildFaqLd(faq);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={renderLdScript(data)}
    />
  );
}
