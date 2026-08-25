"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Mail, Lock } from "lucide-react";
import { toast } from "sonner";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      // Fetch CSRF token first (sets the csrf cookie + returns the token).
      const csrfRes = await fetch("/api/auth/csrf", { credentials: "include" });
      const { csrfToken } = await csrfRes.json();

      // POST credentials callback with the CSRF token — this sets the session cookie.
      const res = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        credentials: "include",
        body: new URLSearchParams({
          email,
          password,
          csrfToken,
          callbackUrl,
          json: "true",
        }).toString(),
      });

      if (!res.ok) {
        toast.error("Sign in failed", { description: "Please check your credentials." });
        setLoading(false);
        return;
      }

      const data = await res.json().catch(() => ({}));
      // On CSRF mismatch, NextAuth returns { url: ".../api/auth/signin?csrf=true" }.
      if (data?.url && String(data.url).includes("csrf=true")) {
        toast.error("Session expired", { description: "Please try again." });
        setLoading(false);
        return;
      }

      // Verify the session was actually created.
      const sessionRes = await fetch("/api/auth/session", { credentials: "include" });
      const session = await sessionRes.json();
      if (!session?.user) {
        toast.error("Invalid email or password", {
          description: "Please check your credentials and try again.",
        });
        setLoading(false);
        return;
      }

      toast.success("Welcome back!", {
        description: `Signed in as ${session.user.name || session.user.email}.`,
      });
      // Brief delay so the toast is visible, then navigate.
      setTimeout(() => {
        router.push(callbackUrl);
        router.refresh();
      }, 300);
    } catch (err) {
      console.error("Login error:", err);
      toast.error("Something went wrong");
      setLoading(false);
    }
  }

  return (
    <Card className="border-border shadow-lg">
      <CardHeader className="space-y-1">
        <CardTitle className="font-serif text-2xl">Welcome back</CardTitle>
        <CardDescription>Sign in to your account to continue.</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="pl-9"
                autoComplete="email"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <span className="text-xs text-muted-foreground">Min 8 characters</span>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-9"
                autoComplete="current-password"
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign in
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">Create one</Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
