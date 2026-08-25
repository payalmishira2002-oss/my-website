import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export type Crumb = { label: string; href?: string };

export function BreadcrumbNav({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground overflow-x-auto scrollbar-editorial">
      <Link href="/" className="inline-flex items-center hover:text-primary transition-colors shrink-0">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1 shrink-0">
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
          {item.href ? (
            <Link href={item.href} className="hover:text-primary transition-colors truncate">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-foreground truncate">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
