"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { PageHeader } from "@/components/dashboard/ui-bits";

type Author = {
  id: string;
  displayName: string;
  bio: string | null;
  expertise: string | null;
  profileImage: string | null;
  socialLinks: string | null;
};

export function ProfileForm({
  user,
  author,
}: {
  user: { id: string; name?: string | null; email?: string | null; username?: string | null; image?: string | null; bio?: string | null; website?: string | null };
  author: Author | null;
}) {
  const [name, setName] = useState(user.name || "");
  const [username, setUsername] = useState(user.username || "");
  const [bio, setBio] = useState(user.bio || "");
  const [website, setWebsite] = useState(user.website || "");
  const [image, setImage] = useState(user.image || "");

  const [displayName, setDisplayName] = useState(author?.displayName || "");
  const [authorBio, setAuthorBio] = useState(author?.bio || "");
  const [expertise, setExpertise] = useState(author?.expertise || "");
  const [profileImage, setProfileImage] = useState(author?.profileImage || "");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const body: any = { name, username, bio, website, image };
      if (author) {
        body.author = { displayName, bio: authorBio, expertise, profileImage };
      }
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Profile updated");
      } else if (data.errors) {
        toast.error(Object.values(data.errors).join(", "));
      } else {
        toast.error(data.error || "Update failed");
      }
    } catch {
      toast.error("Update failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <PageHeader title="Profile" description="Manage your account and public profile." />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account */}
        <Card>
          <CardHeader><CardTitle className="font-serif text-base">Account</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="username">Username</Label>
              <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} className="mt-1 font-mono" />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user.email || ""} disabled className="mt-1 bg-muted" />
              <p className="mt-1 text-xs text-muted-foreground">Email cannot be changed.</p>
            </div>
            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={3} className="mt-1 resize-none" placeholder="A short bio shown on your profile" />
            </div>
            <div>
              <Label htmlFor="website">Website</Label>
              <Input id="website" value={website} onChange={(e) => setWebsite(e.target.value)} className="mt-1" placeholder="https://" />
            </div>
            <div>
              <Label htmlFor="image">Avatar URL</Label>
              <Input id="image" value={image} onChange={(e) => setImage(e.target.value)} className="mt-1" placeholder="https://" />
            </div>
          </CardContent>
        </Card>

        {/* Author profile */}
        {author && (
          <Card>
            <CardHeader><CardTitle className="font-serif text-base">Author profile</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="displayName">Display name</Label>
                <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="authorBio">Author bio</Label>
                <Textarea id="authorBio" value={authorBio} onChange={(e) => setAuthorBio(e.target.value)} rows={4} className="mt-1 resize-none" placeholder="Your public author bio" />
              </div>
              <div>
                <Label htmlFor="expertise">Expertise</Label>
                <Input id="expertise" value={expertise} onChange={(e) => setExpertise(e.target.value)} className="mt-1" placeholder="Comma-separated, e.g. AI, Startups, Finance" />
              </div>
              <div>
                <Label htmlFor="profileImage">Profile image URL</Label>
                <Input id="profileImage" value={profileImage} onChange={(e) => setProfileImage(e.target.value)} className="mt-1" placeholder="https://" />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save changes
        </Button>
      </div>
    </form>
  );
}
