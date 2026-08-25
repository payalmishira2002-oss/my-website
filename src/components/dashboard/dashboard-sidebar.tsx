"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PenLine,
  FileText,
  User,
  Bookmark,
  ShieldCheck,
  Users,
  FolderTree,
  Tags,
  Settings,
  ScrollText,
  Flag,
  ExternalLink,
  Gavel,
  MessageSquare,
  BarChart3,
  UserCheck,
  History,
} from "lucide-react";
import type { Role } from "@/lib/roles";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type NavItem = { label: string; href: string; icon: React.ReactNode; roles: Role[] };

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-4 w-4" />, roles: ["USER", "AUTHOR", "EDITOR", "ADMIN"] },
  { label: "Following", href: "/dashboard/following", icon: <UserCheck className="h-4 w-4" />, roles: ["USER", "AUTHOR", "EDITOR", "ADMIN"] },
  { label: "History", href: "/dashboard/history", icon: <History className="h-4 w-4" />, roles: ["USER", "AUTHOR", "EDITOR", "ADMIN"] },
  { label: "Bookmarks", href: "/dashboard/bookmarks", icon: <Bookmark className="h-4 w-4" />, roles: ["USER", "AUTHOR", "EDITOR", "ADMIN"] },
  { label: "My Articles", href: "/dashboard/articles", icon: <FileText className="h-4 w-4" />, roles: ["AUTHOR", "EDITOR", "ADMIN"] },
  { label: "Analytics", href: "/dashboard/analytics", icon: <BarChart3 className="h-4 w-4" />, roles: ["AUTHOR", "EDITOR", "ADMIN"] },
  { label: "Write Article", href: "/dashboard/articles/new", icon: <PenLine className="h-4 w-4" />, roles: ["AUTHOR", "EDITOR", "ADMIN"] },
  { label: "Profile", href: "/dashboard/profile", icon: <User className="h-4 w-4" />, roles: ["USER", "AUTHOR", "EDITOR", "ADMIN"] },
  { label: "Editor Desk", href: "/editor", icon: <Gavel className="h-4 w-4" />, roles: ["EDITOR", "ADMIN"] },
  { label: "Comments", href: "/admin/comments", icon: <MessageSquare className="h-4 w-4" />, roles: ["EDITOR", "ADMIN"] },
  { label: "Reports", href: "/admin/reports", icon: <Flag className="h-4 w-4" />, roles: ["EDITOR", "ADMIN"] },
  { label: "Admin Panel", href: "/admin", icon: <ShieldCheck className="h-4 w-4" />, roles: ["ADMIN"] },
  { label: "Analytics", href: "/admin/analytics", icon: <BarChart3 className="h-4 w-4" />, roles: ["ADMIN"] },
  { label: "Users", href: "/admin/users", icon: <Users className="h-4 w-4" />, roles: ["ADMIN"] },
  { label: "Articles", href: "/admin/articles", icon: <FileText className="h-4 w-4" />, roles: ["ADMIN"] },
  { label: "Categories", href: "/admin/categories", icon: <FolderTree className="h-4 w-4" />, roles: ["ADMIN"] },
  { label: "Tags", href: "/admin/tags", icon: <Tags className="h-4 w-4" />, roles: ["ADMIN"] },
  { label: "Settings", href: "/admin/settings", icon: <Settings className="h-4 w-4" />, roles: ["ADMIN"] },
  { label: "Audit Log", href: "/admin/audit", icon: <ScrollText className="h-4 w-4" />, roles: ["ADMIN"] },
];

export function DashboardSidebar({
  user,
}: {
  user: { id: string; name?: string | null; email?: string | null; image?: string | null; role: string };
}) {
  const pathname = usePathname();
  const role = user.role as Role;
  const items = NAV.filter((n) => n.roles.includes(role));

  // Group items
  const groups: { title?: string; items: NavItem[] }[] = [];
  const authoring = items.filter((n) => ["/dashboard", "/dashboard/following", "/dashboard/history", "/dashboard/bookmarks", "/dashboard/articles", "/dashboard/articles/new", "/dashboard/analytics", "/dashboard/profile"].includes(n.href));
  const moderation = items.filter((n) => ["/editor", "/admin/comments", "/admin/reports"].includes(n.href));
  const admin = items.filter((n) => ["/admin", "/admin/analytics", "/admin/users", "/admin/articles", "/admin/categories", "/admin/tags", "/admin/settings", "/admin/audit"].includes(n.href));
  if (authoring.length) groups.push({ items: authoring });
  if (moderation.length) groups.push({ title: "Moderation", items: moderation });
  if (admin.length) groups.push({ title: "Administration", items: admin });

  return (
    <div className="flex h-full flex-col">
      {/* User card */}
      <div className="flex items-center gap-3 border-b border-border p-4">
        <Avatar className="h-10 w-10">
          <AvatarImage src={user.image || undefined} alt={user.name || "User"} />
          <AvatarFallback className="bg-primary/10 text-primary font-serif font-bold">
            {(user.name || user.email || "U").charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.name || "User"}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
        <Badge variant="secondary" className="text-xs">{role}</Badge>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto scrollbar-editorial p-3">
        {groups.map((group, gi) => (
          <div key={gi} className="mb-4">
            {group.title && (
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group.title}</p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const exact = pathname === item.href;
                const prefix = !["/dashboard", "/admin"].includes(item.href) && pathname.startsWith(item.href + "/");
                const active = exact || prefix;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
          Back to site
        </Link>
      </div>
    </div>
  );
}
