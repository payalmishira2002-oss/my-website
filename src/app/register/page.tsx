import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = buildMetadata({
  title: "Create account",
  description: "Create your free account on The Editorial.",
  noindex: true,
});

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 lg:py-20">
      <div className="mb-6 text-center">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-primary text-primary-foreground font-serif text-lg font-bold">T</span>
        </Link>
      </div>
      <RegisterForm />
    </div>
  );
}
