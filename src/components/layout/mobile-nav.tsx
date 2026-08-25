"use client";

import { useState } from "react";
import Link from "next/link";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, Search } from "lucide-react";
import type { Category, SiteSettings } from "@prisma/client";

export function MobileNav({
  categories,
  settings,
}: {
  categories: (Category & { children: Category[] })[];
  settings: SiteSettings | null;
}) {
  const [open, setOpen] = useState(false);
  const top = categories.filter((c) => !c.parentId);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden rounded-full" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] sm:w-[360px] overflow-y-auto scrollbar-editorial">
        <SheetHeader>
          <SheetTitle className="font-serif text-xl">{settings?.siteName || "The Editorial"}</SheetTitle>
        </SheetHeader>
        <nav className="mt-4 flex flex-col gap-1">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            Home
          </Link>
          <Link
            href="/search"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            <Search className="h-4 w-4" /> Search
          </Link>
          <div className="my-2 h-px bg-border" />
          <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sectors</p>
          {top.map((c) => (
            <div key={c.id} className="flex flex-col">
              <Link
                href={`/${c.slug}`}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
              >
                {c.name}
              </Link>
              {c.children.length > 0 && (
                <div className="ml-3 border-l border-border pl-2">
                  {c.children.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/${c.slug}/${sub.slug}`}
                      onClick={() => setOpen(false)}
                      className="block rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="my-2 h-px bg-border" />
          <Link href="/write-for-us" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">Write for us</Link>
          <Link href="/about" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">About</Link>
          <Link href="/contact" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent">Contact</Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
