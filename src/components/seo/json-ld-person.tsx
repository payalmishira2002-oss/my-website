import { SITE_URL, authorUrl } from "@/lib/seo";
import { cleanLd, renderLdScript, type JsonLd } from "./_helpers";

type PersonInput = {
  displayName?: string | null;
  slug?: string | null;
  bio?: string | null;
  profileImage?: string | null;
  expertise?: string | null;
  socialLinks?: string | null;
  user?: {
    name?: string | null;
    image?: string | null;
    bio?: string | null;
    socialLinks?: string | null;
    website?: string | null;
  } | null;
};

function toAbsolute(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${SITE_URL}${url}`;
  return `${SITE_URL}/${url}`;
}

/**
 * Parse the socialLinks JSON string column into a `sameAs` array of URLs.
 * Both Author.socialLinks and User.socialLinks are JSON strings.
 */
function parseSameAs(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return [];
    const values = Object.values(parsed as Record<string, unknown>);
    return values.filter((v): v is string => typeof v === "string" && v.length > 0);
  } catch {
    return [];
  }
}

/**
 * Build the raw Person JSON-LD object.
 */
export function buildPersonLd(person: PersonInput): JsonLd {
  const name = person.displayName || person.user?.name || undefined;
  const url = person.slug ? authorUrl(person.slug) : undefined;
  const image = toAbsolute(person.profileImage || person.user?.image);
  const description = person.bio || person.user?.bio || undefined;
  const sameAsList = parseSameAs(person.socialLinks || person.user?.socialLinks);
  if (person.user?.website) sameAsList.push(person.user.website);
  const sameAs = sameAsList.filter((v, i, arr) => arr.indexOf(v) === i);

  return cleanLd({
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    url,
    image,
    description,
    sameAs: sameAs.length ? sameAs : undefined,
  });
}

/**
 * Server component that renders Person JSON-LD.
 */
export function JsonLdPerson({ person }: { person: PersonInput }) {
  const data = buildPersonLd(person);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={renderLdScript(data)}
    />
  );
}
