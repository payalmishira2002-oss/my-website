export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// Ensure uniqueness by appending -2, -3, etc.
export function uniqueSlug(
  base: string,
  existing: (slug: string) => boolean
): string {
  let slug = slugify(base) || "untitled";
  let candidate = slug;
  let i = 2;
  while (existing(candidate)) {
    candidate = `${slug}-${i}`;
    i++;
  }
  return candidate;
}
