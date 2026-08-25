import { z } from "zod";

export const emailSchema = z.string().email().max(254).toLowerCase();
export const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers and underscores");
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const articleSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(200),
  slug: z.string().min(3).max(80).regex(/^[a-z0-9-]+$/).optional().or(z.literal("")),
  excerpt: z.string().max(500).optional().or(z.literal("")),
  content: z.string().min(20, "Content must be at least 20 characters"),
  categoryId: z.string().min(1, "Category is required"),
  featuredImage: z.string().url().optional().or(z.literal("")),
  seoTitle: z.string().max(70).optional().or(z.literal("")),
  seoDescription: z.string().max(180).optional().or(z.literal("")),
  canonicalUrl: z.string().url().optional().or(z.literal("")),
  tags: z.array(z.string()).max(10).optional().default([]),
  takeaways: z.array(z.string()).max(8).optional().default([]),
  faq: z.array(z.object({ q: z.string(), a: z.string() })).max(10).optional().default([]),
  sources: z.array(z.object({ title: z.string(), url: z.string().optional() })).max(20).optional().default([]),
});

export const commentSchema = z.object({
  articleId: z.string().min(1),
  content: z.string().min(2, "Comment is too short").max(2000),
  parentId: z.string().optional().or(z.literal("")),
});

export const categorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().or(z.literal("")),
  description: z.string().max(500).optional().or(z.literal("")),
  parentId: z.string().optional().or(z.literal("")),
  image: z.string().url().optional().or(z.literal("")),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
  status: z.enum(["ACTIVE", "HIDDEN"]).optional().default("ACTIVE"),
  seoTitle: z.string().max(70).optional().or(z.literal("")),
  seoDescription: z.string().max(180).optional().or(z.literal("")),
});

export const tagSchema = z.object({
  name: z.string().min(2).max(50),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().or(z.literal("")),
  description: z.string().max(300).optional().or(z.literal("")),
});

export const reportSchema = z.object({
  articleId: z.string().min(1),
  reason: z.enum(["SPAM", "INCORRECT_INFO", "COPYRIGHT", "OFFENSIVE", "OTHER"]),
  description: z.string().max(1000).optional().or(z.literal("")),
});

export const profileSchema = z.object({
  name: z.string().min(2).max(80).optional().or(z.literal("")),
  bio: z.string().max(500).optional().or(z.literal("")),
  website: z.string().url().optional().or(z.literal("")),
  username: usernameSchema.optional(),
  image: z.string().url().optional().or(z.literal("")),
  socialLinks: z
    .object({
      twitter: z.string().optional().or(z.literal("")),
      linkedin: z.string().optional().or(z.literal("")),
      github: z.string().optional().or(z.literal("")),
      website: z.string().optional().or(z.literal("")),
    })
    .optional(),
});

export const authorProfileSchema = z.object({
  displayName: z.string().min(2).max(80),
  bio: z.string().max(1000).optional().or(z.literal("")),
  expertise: z.string().max(200).optional().or(z.literal("")),
  profileImage: z.string().url().optional().or(z.literal("")),
  socialLinks: z
    .object({
      twitter: z.string().optional().or(z.literal("")),
      linkedin: z.string().optional().or(z.literal("")),
      github: z.string().optional().or(z.literal("")),
      website: z.string().optional().or(z.literal("")),
    })
    .optional(),
});

export const siteSettingsSchema = z.object({
  siteName: z.string().min(2).max(80),
  siteDescription: z.string().max(300),
  logo: z.string().url().optional().or(z.literal("")),
  favicon: z.string().url().optional().or(z.literal("")),
  defaultSeoTitle: z.string().max(70),
  defaultSeoDescription: z.string().max(180),
  contactEmail: z.string().email(),
  footerText: z.string().max(300),
  postsPerPage: z.number().int().min(3).max(60),
  socialLinks: z.string().optional(),
});

// Safe-parse helper that returns a normalized error object.
export function parseInput<T>(schema: z.ZodSchema<T>, data: unknown) {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true as const, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "_";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false as const, errors };
}
