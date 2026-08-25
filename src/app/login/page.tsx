import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = buildMetadata({
  title: "Sign in",
  description: "Sign in to your account.",
  noindex: true,
});

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 lg:py-20">
      <div className="mb-6 text-center">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-primary text-primary-foreground font-serif text-lg font-bold">T</span>
        </Link>
      </div>
      <LoginForm />
      <div className="mt-6 rounded-lg border border-dashed border-border bg-secondary/30 p-4 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground mb-1">Demo accounts</p>
        <p>Reader: reader@editorial.test / reader1234</p>
        <p>Author: ananya@editorial.test / author1234</p>
        <p>Editor: editor@editorial.test / editor1234</p>
        <p>Admin: admin@editorial.test / admin1234</p>
      </div>
    </div>
  );
}
