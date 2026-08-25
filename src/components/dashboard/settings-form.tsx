"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

type Settings = {
  siteName: string;
  siteDescription: string;
  logo: string | null;
  favicon: string | null;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  contactEmail: string;
  footerText: string;
  postsPerPage: number;
  socialLinks: string | null;
} | null;

export function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [form, setForm] = useState({
    siteName: initial?.siteName || "",
    siteDescription: initial?.siteDescription || "",
    logo: initial?.logo || "",
    favicon: initial?.favicon || "",
    defaultSeoTitle: initial?.defaultSeoTitle || "",
    defaultSeoDescription: initial?.defaultSeoDescription || "",
    contactEmail: initial?.contactEmail || "",
    footerText: initial?.footerText || "",
    postsPerPage: initial?.postsPerPage || 9,
    socialLinks: initial?.socialLinks || '{\n  "twitter": "",\n  "linkedin": "",\n  "facebook": ""\n}',
  });
  const [loading, setLoading] = useState(false);

  async function save() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Settings saved");
        router.refresh();
      } else if (data.errors) {
        toast.error(Object.values(data.errors).join(", "));
      } else {
        toast.error(data.error || "Save failed");
      }
    } catch {
      toast.error("Save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-6 max-w-2xl">
        <div>
          <Label htmlFor="siteName">Site name</Label>
          <Input id="siteName" value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="siteDesc">Site description</Label>
          <Textarea id="siteDesc" value={form.siteDescription} onChange={(e) => setForm({ ...form, siteDescription: e.target.value })} rows={2} className="mt-1 resize-none" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="seoTitle">Default SEO title</Label>
            <Input id="seoTitle" value={form.defaultSeoTitle} onChange={(e) => setForm({ ...form, defaultSeoTitle: e.target.value })} className="mt-1" maxLength={70} />
          </div>
          <div>
            <Label htmlFor="contactEmail">Contact email</Label>
            <Input id="contactEmail" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="mt-1" />
          </div>
        </div>
        <div>
          <Label htmlFor="seoDesc">Default SEO description</Label>
          <Textarea id="seoDesc" value={form.defaultSeoDescription} onChange={(e) => setForm({ ...form, defaultSeoDescription: e.target.value })} rows={2} className="mt-1 resize-none" maxLength={180} />
        </div>
        <div>
          <Label htmlFor="footer">Footer text</Label>
          <Input id="footer" value={form.footerText} onChange={(e) => setForm({ ...form, footerText: e.target.value })} className="mt-1" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="logo">Logo URL</Label>
            <Input id="logo" value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} className="mt-1" placeholder="https://" />
          </div>
          <div>
            <Label htmlFor="postsPerPage">Posts per page</Label>
            <Input id="postsPerPage" type="number" min={3} max={60} value={form.postsPerPage} onChange={(e) => setForm({ ...form, postsPerPage: parseInt(e.target.value) || 9 })} className="mt-1" />
          </div>
        </div>
        <div>
          <Label htmlFor="social">Social links (JSON)</Label>
          <Textarea id="social" value={form.socialLinks} onChange={(e) => setForm({ ...form, socialLinks: e.target.value })} rows={4} className="mt-1 font-mono text-xs" />
        </div>
        <div className="flex justify-end">
          <Button onClick={save} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
