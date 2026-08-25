"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Mail, Lock, AlertCircle, CheckCircle2 } from "lucide-react";

export function LoginForm() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";
  const errorParam = params.get("error");
  const registeredEmail = params.get("email");
  const isRegistered = params.get("registered") === "1";
  const [email, setEmail] = useState(registeredEmail || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [csrfToken, setCsrfToken] = useState<string>("");
  const formRef = useRef<HTMLFormElement>(null);

  // Fetch the CSRF token on mount — this also sets the csrf cookie in the
  // browser so that the subsequent native form POST passes CSRF validation.
  useEffect(() => {
    fetch("/api/auth/csrf", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setCsrfToken(d.csrfToken || ""))
      .catch(() => {});
  }, []);

  const errorMessage = errorParam === "CredentialsSignin"
    ? "Invalid email or password. Please try again."
    : errorParam === "Configuration"
    ? "Server configuration error. Please contact support."
    : errorParam
    ? "Sign in failed. Please try again."
    : null;

  function onSubmit(e: React.FormEvent) {
    if (!csrfToken) {
      // Token not loaded yet — prevent submit and retry shortly.
      e.preventDefault();
      setTimeout(() => formRef.current?.requestSubmit(), 200);
      return;
    }
    // IMPORTANT: Do NOT call setState here. In React 19, any state update
    // during the onSubmit handler cancels the native form submission.
    // The browser will navigate away on success, so we don't need a
    // loading spinner — the navigation itself is the feedback.
  }

  return (
    <Card className="border-border shadow-lg">
      <CardHeader className="space-y-1">
        <CardTitle className="font-serif text-2xl">Welcome back</CardTitle>
        <CardDescription>Sign in to your account to continue.</CardDescription>
      </CardHeader>
      <form
        ref={formRef}
        action="/api/auth/callback/credentials"
        method="POST"
        onSubmit={onSubmit}
      >
        {/* NextAuth required hidden fields */}
        <input type="hidden" name="csrfToken" value={csrfToken} />
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <CardContent className="space-y-4">
          {isRegistered && (
            <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>Account created successfully. Sign in with your new credentials.</span>
            </div>
          )}
          {errorMessage && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                name="email"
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
                name="password"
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
          <Button type="submit" className="w-full" disabled={loading || !csrfToken}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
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
