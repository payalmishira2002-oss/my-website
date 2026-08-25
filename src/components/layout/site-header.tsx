import Link from "next/link";
import { Search, Menu, PenLine, User as UserIcon, LayoutDashboard, LogOut } from "lucide-react";
import { getActiveCategories } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { SiteSettings } from "@prisma/client";

export async function SiteHeader({ settings }: { settings: SiteSettings | null }) {
  const [categories, user] = await Promise.all([getActiveCategories(), getCurrentUser()]);
  const unreadCount = user
    ? await db.notification.count({ where: { userId: user.id, isRead: false } }).catch(() => 0)
    : 0;

  const topCategories = categories.filter((c) => !c.parentId).slice(0, 8);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* Mobile menu */}
        <MobileNav categories={categories} settings={settings} />

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-primary text-primary-foreground font-serif text-lg font-bold">
            {settings?.siteName?.[0] || "T"}
          </span>
          <span className="hidden sm:block font-serif text-xl font-bold tracking-tight">
            {settings?.siteName || "The Editorial"}
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 ml-2">
          {topCategories.map((c) => (
            <Link
              key={c.id}
              href={`/${c.slug}`}
              className="nav-underline px-3 py-2 text-sm font-medium text-foreground/80 hover:text-primary transition-colors"
            >
              {c.name}
            </Link>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Search */}
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link href="/search" aria-label="Search">
            <Search className="h-5 w-5" />
          </Link>
        </Button>

        {/* Theme toggle */}
        <ThemeToggle />

        {/* Notifications (logged-in only) */}
        {user && <NotificationsBell initialUnread={unreadCount} />}

        {/* Auth area */}
        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-accent/60 transition-colors" aria-label="Account menu">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.image || undefined} alt={user.name || "User"} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                    {(user.name || user.email || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:block text-sm font-medium max-w-[100px] truncate">{user.name}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard"><LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard</Link>
              </DropdownMenuItem>
              {(user.role === "AUTHOR" || user.role === "EDITOR" || user.role === "ADMIN") && (
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/articles/new"><PenLine className="mr-2 h-4 w-4" /> Write Article</Link>
                </DropdownMenuItem>
              )}
              {user.role === "EDITOR" && (
                <DropdownMenuItem asChild>
                  <Link href="/editor"><UserIcon className="mr-2 h-4 w-4" /> Editor Desk</Link>
                </DropdownMenuItem>
              )}
              {user.role === "ADMIN" && (
                <DropdownMenuItem asChild>
                  <Link href="/admin"><LayoutDashboard className="mr-2 h-4 w-4" /> Admin Panel</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/api/auth/signout" className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
