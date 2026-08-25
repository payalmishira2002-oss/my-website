"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { parseJson } from "@/lib/json";

export type SiteSettingsData = {
  id?: string;
  siteName: string;
  siteDescription: string;
  logo: string | null;
  favicon: string | null;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  socialLinks: string | null;
  contactEmail: string;
  footerText: string;
  postsPerPage: number;
};

export function AdminSettingsForm({ initial }: { initial: SiteSettingsData }) {
  const [siteName, setSiteName] = useState(initial.siteName);
  const [siteDescription, setSiteDescription] = useState(initial.siteDescription);
  const [logo, setLogo] = useState(initial.logo ?? "");
  const [favicon, setFavicon] = useState(initial.favicon ?? "");
  const [defaultSeoTitle, setDefaultSeoTitle] = useState(initial.defaultSeoTitle);
  const [defaultSeoDescription, setDefaultSeoDescription] = useState(
    initial.defaultSeoDescription
  );
  const [contactEmail, setContactEmail] = useState(initial.contactEmail);
  const [footerText, setFooterText] = useState(initial.footerText);
  const [postsPerPage, setPostsPerPage] = useState<number>(initial.postsPerPage);

  // social links edited as raw JSON string
  const parsedSocial = parseJson<Record<string, string>>(
    initial.socialLinks,
    {}
  );
  const [twitter, setTwitter] = useState(parsedSocial.twitter ?? "");
  const [linkedin, setLinkedin] = useState(parsedSocial.linkedin ?? "");
  const [github, setGithub] = useState(parsedSocial.github ?? "");
  const [instagram, setInstagram] = useState(parsedSocial.instagram ?? "");
  const [youtube, setYoutube] = useState(parsedSocial.youtube ?? "");

  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const socialLinks = JSON.stringify({
        twitter: twitter.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
        github: github.trim() || undefined,
        instagram: instagram.trim() || undefined,
        youtube: youtube.trim() || undefined,
      });
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteName: siteName.trim(),
          siteDescription: siteDescription.trim(),
          logo: logo.trim(),
          favicon: favicon.trim(),
          defaultSeoTitle: defaultSeoTitle.trim(),
          defaultSeoDescription: defaultSeoDescription.trim(),
          socialLinks,
          contactEmail: contactEmail.trim(),
          footerText: footerText.trim(),
          postsPerPage: Number(postsPerPage) || 9,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (data?.errors) {
          const firstErr = Object.values(data.errors)[0];
          toast.error(firstErr || data.error || "Failed to save");
        } else {
          toast.error(data?.error || "Failed to save settings");
        }
        return;
      }
      toast.success("Site settings updated");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <h2 className="font-serif text-lg font-bold">Site identity</h2>
        <p className="text-sm text-muted-foreground">
          The name and tagline shown across the site.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <div>
            <Label htmlFor="siteName" className="text-xs">Site name</Label>
            <Input
              id="siteName"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="mt-1"
              required
              maxLength={80}
            />
          </div>
          <div>
            <Label htmlFor="siteDescription" className="text-xs">
              Site description
            </Label>
            <Textarea
              id="siteDescription"
              value={siteDescription}
              onChange={(e) => setSiteDescription(e.target.value)}
              className="mt-1 min-h-[80px]"
              maxLength={300}
            />
          </div>
          <div>
            <Label htmlFor="logo" className="text-xs">Logo URL</Label>
            <Input
              id="logo"
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
              className="mt-1"
              placeholder="https://"
            />
          </div>
          <div>
            <Label htmlFor="favicon" className="text-xs">Favicon URL</Label>
            <Input
              id="favicon"
              value={favicon}
              onChange={(e) => setFavicon(e.target.value)}
              className="mt-1"
              placeholder="https://"
            />
          </div>
          <div>
            <Label htmlFor="postsPerPage" className="text-xs">
              Articles per page (3–60)
            </Label>
            <Input
              id="postsPerPage"
              type="number"
              min={3}
              max={60}
              value={postsPerPage}
              onChange={(e) => setPostsPerPage(Number(e.target.value) || 9)}
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-serif text-lg font-bold">Default SEO</h2>
        <p className="text-sm text-muted-foreground">
          Used when individual pages don't override.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <div>
            <Label htmlFor="defaultSeoTitle" className="text-xs">
              Default SEO title
            </Label>
            <Input
              id="defaultSeoTitle"
              value={defaultSeoTitle}
              onChange={(e) => setDefaultSeoTitle(e.target.value)}
              className="mt-1"
              required
              maxLength={70}
            />
            <div className="mt-1 text-right text-[0.65rem] text-muted-foreground">
              {defaultSeoTitle.length}/70
            </div>
          </div>
          <div>
            <Label htmlFor="defaultSeoDescription" className="text-xs">
              Default meta description
            </Label>
            <Textarea
              id="defaultSeoDescription"
              value={defaultSeoDescription}
              onChange={(e) => setDefaultSeoDescription(e.target.value)}
              className="mt-1 min-h-[80px]"
              maxLength={180}
            />
            <div className="mt-1 text-right text-[0.65rem] text-muted-foreground">
              {defaultSeoDescription.length}/180
            </div>
          </div>
          <div>
            <Label htmlFor="contactEmail" className="text-xs">Contact email</Label>
            <Input
              id="contactEmail"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="mt-1"
              required
            />
          </div>
          <div>
            <Label htmlFor="footerText" className="text-xs">Footer text</Label>
            <Textarea
              id="footerText"
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              className="mt-1 min-h-[60px]"
              maxLength={300}
            />
          </div>
        </div>
      </Card>

      <Card className="p-6 lg:col-span-2">
        <h2 className="font-serif text-lg font-bold">Social links</h2>
        <p className="text-sm text-muted-foreground">
          Shown in the site footer and used in JSON-LD structured data.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label htmlFor="twitter" className="text-xs">Twitter / X</Label>
            <Input
              id="twitter"
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              className="mt-1"
              placeholder="https://twitter.com/..."
            />
          </div>
          <div>
            <Label htmlFor="linkedin" className="text-xs">LinkedIn</Label>
            <Input
              id="linkedin"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              className="mt-1"
              placeholder="https://linkedin.com/..."
            />
          </div>
          <div>
            <Label htmlFor="github" className="text-xs">GitHub</Label>
            <Input
              id="github"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              className="mt-1"
              placeholder="https://github.com/..."
            />
          </div>
          <div>
            <Label htmlFor="instagram" className="text-xs">Instagram</Label>
            <Input
              id="instagram"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              className="mt-1"
              placeholder="https://instagram.com/..."
            />
          </div>
          <div>
            <Label htmlFor="youtube" className="text-xs">YouTube</Label>
            <Input
              id="youtube"
              value={youtube}
              onChange={(e) => setYoutube(e.target.value)}
              className="mt-1"
              placeholder="https://youtube.com/..."
            />
          </div>
        </div>
      </Card>

      <div className="lg:col-span-2">
        <Button type="submit" disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save settings
        </Button>
      </div>
    </form>
  );
}
