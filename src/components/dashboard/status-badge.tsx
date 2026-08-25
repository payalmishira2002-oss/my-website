import { Badge } from "@/components/ui/badge";
import { ARTICLE_STATUS_META, type ArticleStatus } from "@/lib/roles";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const meta = ARTICLE_STATUS_META[status as ArticleStatus];
  if (!meta) {
    return (
      <Badge variant="outline" className={cn("text-xs", className)}>
        {status}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={cn("border text-xs font-medium", meta.color, className)}
    >
      {meta.label}
    </Badge>
  );
}
