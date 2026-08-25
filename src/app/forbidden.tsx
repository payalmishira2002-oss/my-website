import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole, LayoutDashboard, Home } from "lucide-react";

export const metadata: Metadata = {
  title: "Access restricted",
  description: "You don't have permission to view this section.",
  robots: { index: false, follow: true },
};

export default function Forbidden() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary">
        <LockKeyhole className="h-8 w-8" />
      </div>
      <p className="mt-6 font-serif text-[5rem] sm:text-[7rem] font-bold leading-none text-foreground/20">
        403
      </p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold tracking-tight">
        You don&apos;t have access to this section.
      </h1>
      <p className="mt-4 max-w-xl text-base text-muted-foreground">
        Your account doesn&apos;t have the role required to view this page.
        If you think this is a mistake, ask an administrator to update your
        permissions.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <LayoutDashboard className="h-4 w-4" /> Go to dashboard
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-5 py-2.5 text-sm font-medium transition-colors hover:bg-secondary"
        >
          <Home className="h-4 w-4" /> Back to homepage
        </Link>
      </div>
    </section>
  );
}
