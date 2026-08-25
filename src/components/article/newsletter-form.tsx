"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    // MVP: just show success — wire to real email later
    await new Promise((r) => setTimeout(r, 600));
    toast.success("You're subscribed!", { description: "Look out for the weekly brief in your inbox." });
    setEmail("");
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2">
      <Input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="bg-primary-foreground/95 text-foreground border-0 placeholder:text-muted-foreground"
        aria-label="Email address"
      />
      <Button type="submit" size="sm" variant="secondary" disabled={loading} className="w-full">
        {loading ? "Subscribing…" : "Subscribe"}
      </Button>
    </form>
  );
}
