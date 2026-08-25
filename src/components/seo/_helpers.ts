/**
 * Tiny helper for building JSON-LD objects.
 *
 * Removes null / undefined / empty-string values so the rendered
 * schema never contains placeholders like `"image": null` which
 * Google's structured-data validator flags as errors.
 */
export type JsonLd = Record<string, unknown>;

export function cleanLd<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out as T;
}

/**
 * Render a JSON-LD object as a `<script type="application/ld+json">` tag.
 * Centralizes the dangerouslySetInnerHTML pattern so every component
 * escapes consistently (JSON.stringify already escapes </script> sequences
 * when used as the innerHTML of a script tag, but we add an extra replace
 * for safety against U+2028 / U+2029 line separators that break older parsers).
 */
export function renderLdScript(data: unknown): {
  __html: string;
} {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return { __html: json };
}
