"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/seo";
import { Loader2 } from "lucide-react";

export type AdminUserRow = {
  id: string;
  name: string | null;
  email: string;
  username: string | null;
  role: string;
  status: string;
  image: string | null;
  bio: string | null;
  createdAt: string;
  _count: { comments: number; bookmarks: number; auditLogs: number; media: number };
};

const ROLES = ["USER", "AUTHOR", "EDITOR", "ADMIN"] as const;
const STATUSES = ["ACTIVE", "SUSPENDED", "BANNED"] as const;

const ROLE_TONES: Record<string, string> = {
  USER: "border-border bg-muted text-foreground",
  AUTHOR: "border-violet-200 bg-violet-100 text-violet-800",
  EDITOR: "border-cyan-200 bg-cyan-100 text-cyan-800",
  ADMIN: "border-emerald-200 bg-emerald-100 text-emerald-800",
};

const STATUS_TONES: Record<string, string> = {
  ACTIVE: "border-emerald-200 bg-emerald-100 text-emerald-800",
  SUSPENDED: "border-amber-200 bg-amber-100 text-amber-800",
  BANNED: "border-rose-200 bg-rose-100 text-rose-800",
};

export function AdminUsersTable({ initialUsers }: { initialUsers: AdminUserRow[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [filterRole, setFilterRole] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [pendingAction, setPendingAction] = useState<{
    user: AdminUserRow;
    kind: "role" | "status";
    next: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Re-fetch on filter changes
  useEffect(() => {
    const url = new URL("/api/admin/users", window.location.origin);
    if (filterRole !== "ALL") url.searchParams.set("role", filterRole);
    if (search.trim()) url.searchParams.set("q", search.trim());
    fetch(url.toString(), { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.data)) {
          setUsers(d.data as AdminUserRow[]);
        }
      })
      .catch(() => {});
  }, [filterRole, search]);

  const filtered = useMemo(() => {
    return users;
  }, [users]);

  async function applyChange() {
    if (!pendingAction) return;
    const { user, kind, next } = pendingAction;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [kind]: next }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || `Failed to update ${kind}`);
        return;
      }
      toast.success(`${user.email} → ${kind} ${next}`);
      // Optimistic local update
      setUsers((arr) =>
        arr.map((u) =>
          u.id === user.id ? { ...u, [kind]: next } : u
        )
      );
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, username…"
          className="max-w-xs"
        />
        <Select value={filterRole} onValueChange={setFilterRole}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All roles</SelectItem>
            {ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto text-xs text-muted-foreground">
          {filtered.length} user{filtered.length === 1 ? "" : "s"}
        </div>
      </div>

      {/* Table */}
      <Card className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4 sm:pl-6">User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Activity</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="pr-4 text-right sm:pr-6">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                  No users match this filter.
                </TableCell>
              </TableRow>
            ) : null}
            {filtered.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="pl-4 sm:pl-6">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9 border border-border">
                      {u.image ? <AvatarImage src={u.image} alt={u.name ?? "user"} /> : null}
                      <AvatarFallback className="bg-muted text-xs font-semibold">
                        {(u.name || u.email)[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {u.name || "Unnamed"}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {u.email}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Select
                    value={u.role}
                    onValueChange={(next) => {
                      if (next === u.role) return;
                      // Confirm if downgrading or escalating to admin
                      if (
                        next === "ADMIN" ||
                        next === "USER" ||
                        u.role === "ADMIN"
                      ) {
                        setPendingAction({ user: u, kind: "role", next });
                      } else {
                        // Apply directly for USER→AUTHOR and AUTHOR→EDITOR
                        applyDirect(u, "role", next);
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 w-32 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Select
                    value={u.status}
                    onValueChange={(next) => {
                      if (next === u.status) return;
                      if (next !== "ACTIVE") {
                        setPendingAction({ user: u, kind: "status", next });
                      } else {
                        applyDirect(u, "status", next);
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 w-32 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  <div className="flex flex-col gap-0.5">
                    <span>{u._count.comments} comments</span>
                    <span>{u._count.bookmarks} bookmarks</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDateTime(u.createdAt)}
                </TableCell>
                <TableCell className="pr-4 text-right sm:pr-6">
                  <Badge
                    variant="outline"
                    className={`text-[0.65rem] ${ROLE_TONES[u.role]}`}
                  >
                    {u.role}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`ml-1 text-[0.65rem] ${STATUS_TONES[u.status]}`}
                  >
                    {u.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Confirmation dialog */}
      <AlertDialog open={!!pendingAction} onOpenChange={(o) => !o && setPendingAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.kind === "role"
                ? `Change ${pendingAction?.user.email}'s role to ${pendingAction?.next}?`
                : `Mark ${pendingAction?.user.email} as ${pendingAction?.next}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.kind === "role" && pendingAction?.next === "ADMIN"
                ? "This grants full administrative access to the platform, including user management and audit log access."
                : pendingAction?.kind === "role" && pendingAction?.user.role === "ADMIN"
                ? "Removing admin privileges will revoke the user's access to administrative features."
                : pendingAction?.kind === "status" && pendingAction?.next === "BANNED"
                ? "The user will no longer be able to sign in."
                : pendingAction?.kind === "status" && pendingAction?.next === "SUSPENDED"
                ? "The user will be signed out and unable to sign in until reactivated."
                : "This will take effect immediately. The user will be notified."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={applyChange}
              disabled={busy}
              className="gap-2"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

  async function applyDirect(
    user: AdminUserRow,
    kind: "role" | "status",
    next: string
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [kind]: next }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast.error(data?.error || `Failed to update ${kind}`);
        return;
      }
      toast.success(`${user.email} → ${kind} ${next}`);
      setUsers((arr) =>
        arr.map((u) => (u.id === user.id ? { ...u, [kind]: next } : u))
      );
    } finally {
      setBusy(false);
    }
  }
}
