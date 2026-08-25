import Link from "next/link";
import { getActiveCategories } from "@/lib/queries";
import { Mail, Rss } from "lucide-react";
import type { SiteSettings } from "@prisma/client";

export async function SiteFooter({ settings }: { settings: SiteSettings | null }) {
  const categories = await getActiveCategories();
  const top = categories.filter((c) => !c.parentId).slice(0, 6);

  return (
    <footer className="mt-auto border-t border-border bg-secondary/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-primary text-primary-foreground font-serif text-lg font-bold">
                {settings?.siteName?.[0] || "T"}
              </span>
              <span className="font-serif text-xl font-bold">{settings?.siteName || "The Editorial"}</span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-muted-foreground leading-relaxed">
              {settings?.siteDescription || "Independent reporting and analysis across business, finance, technology, career and lifestyle."}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href={`mailto:${settings?.contactEmail || "hello@example.com"}`}
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
              >
                <Mail className="h-4 w-4" /> {settings?.contactEmail || "hello@example.com"}
              </a>
              <Link href="/sitemap.xml" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
                <Rss className="h-4 w-4" /> Sitemap
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-foreground">Sectors</h3>
            <ul className="mt-3 space-y-2">
              {top.map((c) => (
                <li key={c.id}>
                  <Link href={`/${c.slug}`} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-foreground">Company</h3>
            <ul className="mt-3 space-y-2">
              <li><Link href="/about" className="text-sm text-muted-foreground hover:text-primary">About</Link></li>
              <li><Link href="/write-for-us" className="text-sm text-muted-foreground hover:text-primary">Write for us</Link></li>
              <li><Link href="/contact" className="text-sm text-muted-foreground hover:text-primary">Contact</Link></li>
              <li><Link href="/editorial-policy" className="text-sm text-muted-foreground hover:text-primary">Editorial policy</Link></li>
              <li><Link href="/privacy-policy" className="text-sm text-muted-foreground hover:text-primary">Privacy</Link></li>
              <li><Link href="/terms" className="text-sm text-muted-foreground hover:text-primary">Terms</Link></li>
              <li><Link href="/cookie-policy" className="text-sm text-muted-foreground hover:text-primary">Cookies</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 sm:flex-row">
          <p className="text-xs text-muted-foreground">{settings?.footerText || "© The Editorial. All rights reserved."}</p>
          <p className="text-xs text-muted-foreground">Built with Next.js · A people-first publication.</p>
        </div>
      </div>
    </footer>
  );
}
