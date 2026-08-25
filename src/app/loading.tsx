import { Skeleton } from "@/components/ui/skeleton";

/**
 * Branded loading state for route transitions.
 * Mirrors the homepage layout: hero + grid of article cards,
 * so a user navigating between sectors sees the same skeleton shape.
 */
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      {/* Headline */}
      <div className="mb-8 space-y-3">
        <Skeleton className="h-4 w-24 rounded-full" />
        <Skeleton className="h-10 w-3/4 sm:w-1/2 rounded-md" />
        <Skeleton className="h-4 w-2/3 rounded" />
      </div>

      {/* Featured row */}
      <div className="mb-10 grid gap-6 lg:grid-cols-2">
        <Skeleton className="aspect-[16/10] w-full rounded-xl" />
        <div className="flex flex-col justify-center gap-4">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-8 w-full rounded-md" />
          <Skeleton className="h-8 w-5/6 rounded-md" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-2/3 rounded" />
          <div className="mt-2 flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-4 w-32 rounded" />
          </div>
        </div>
      </div>

      {/* Card grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <div className="space-y-3 p-5">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-full rounded" />
              <Skeleton className="h-5 w-5/6 rounded" />
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-2/3 rounded" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="h-4 w-16 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
