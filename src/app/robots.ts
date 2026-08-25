import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Dynamic robots.txt for The Editorial.
 *
 * - Allow: /
 * - Disallow private/auth/admin routes so they never get indexed
 * - Point all crawlers at the sitemap
 * - Advertise the canonical host
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/dashboard/*",
          "/editor",
          "/editor/*",
          "/admin",
          "/admin/*",
          "/login",
          "/register",
          "/api",
          "/bookmarks",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
