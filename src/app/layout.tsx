import type { Metadata } from "next";
import { Playfair_Display, Source_Sans_3, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers/providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { TrendingBar } from "@/components/layout/trending-bar";
import { BackToTop } from "@/components/layout/back-to-top";
import { getSiteSettings } from "@/lib/seo";

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  display: "swap",
});

const sans = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: {
      default: settings?.defaultSeoTitle || "The Editorial — Insights across Business, Tech & More",
      template: "%s — The Editorial",
    },
    description: settings?.defaultSeoDescription || "",
    metadataBase: new URL("https://the-editorial.example.com"),
    icons: { icon: "/logo.svg" },
    openGraph: {
      title: settings?.defaultSeoTitle || "The Editorial",
      description: settings?.defaultSeoDescription || "",
      siteName: settings?.siteName || "The Editorial",
      type: "website",
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings();
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${playfair.variable} ${sans.variable} ${mono.variable} font-sans antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <Providers>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-primary focus:text-primary-foreground focus:px-4 focus:py-2 focus:rounded-md"
          >
            Skip to content
          </a>
          <TrendingBar />
          <SiteHeader settings={settings} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter settings={settings} />
          <BackToTop />
          <Toaster />
          <SonnerToaster richColors position="bottom-right" />
        </Providers>
      </body>
    </html>
  );
}
