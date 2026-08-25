"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface unexpected runtime errors to the server logs.
    console.error("Route error:", error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-serif text-[5rem] sm:text-[7rem] font-bold leading-none text-primary">
        500
      </p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold tracking-tight">
        Something went wrong on our end.
      </h1>
      <p className="mt-4 max-w-xl text-base text-muted-foreground">
        An unexpected error occurred while rendering this page. Our editors
        have been notified. Try reloading — sometimes the next printing
        presses it back into shape.
      </p>

      {error.digest ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Reference: <code className="font-mono">{error.digest}</code>
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <RotateCcw className="h-4 w-4" /> Try again
        </button>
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
