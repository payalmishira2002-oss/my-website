import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "Business", slug: "business", description: "Strategy, leadership, markets and the forces shaping modern enterprise.", sortOrder: 1 },
  { name: "Finance", slug: "finance", description: "Markets, personal finance, investing and the global economy explained clearly.", sortOrder: 2 },
  { name: "Technology", slug: "technology", description: "AI, software, hardware and the people building the future.", sortOrder: 3 },
  { name: "Education", slug: "education", description: "Learning, skills, edtech and the future of work-ready knowledge.", sortOrder: 4 },
  { name: "Career", slug: "career", description: "Jobs, growth, leadership paths and the craft of building a career.", sortOrder: 5 },
  { name: "Lifestyle", slug: "lifestyle", description: "Well-being, culture, design and the everyday choices that compound.", sortOrder: 6 },
  { name: "Travel", slug: "travel", description: "Destinations, journeys and practical guidance for the modern traveller.", sortOrder: 7 },
  { name: "Science", slug: "science", description: "Discoveries, research and ideas reshaping our understanding of the world.", sortOrder: 8 },
  { name: "Auto", slug: "auto", description: "Electric vehicles, industry shifts and the future of mobility.", sortOrder: 9 },
  { name: "Startups", slug: "startups", description: "Founders, funding, product and the operating realities of starting up.", sortOrder: 10, parent: "business" },
];

const USERS = [
  { name: "Admin", username: "admin", email: "admin@editorial.test", password: "admin1234", role: "ADMIN" },
  { name: "Editor Rao", username: "editor.rao", email: "editor@editorial.test", password: "editor1234", role: "EDITOR" },
  { name: "Ananya Sharma", username: "ananya", email: "ananya@editorial.test", password: "author1234", role: "AUTHOR" },
  { name: "Dev Mehta", username: "devmehta", email: "dev@editorial.test", password: "author1234", role: "AUTHOR" },
  { name: "Priya Nair", username: "priya", email: "priya@editorial.test", password: "author1234", role: "AUTHOR" },
  { name: "Reader One", username: "reader1", email: "reader@editorial.test", password: "reader1234", role: "USER" },
];

const TAGS = [
  "AI", "Startups", "Markets", "Climate", "Productivity", "EV", "Funding",
  "Leadership", "Remote Work", "Personal Finance", "Cryptocurrency", "Open Source",
  "Mental Health", "Product", "Growth", "Careers",
];

type ArticleSeed = {
  title: string;
  category: string;
  author: string;
  status?: string;
  isFeatured?: boolean;
  isTrending?: boolean;
  isEditorPick?: boolean;
  tags?: string[];
  excerpt: string;
  body: string;
  takeaways?: string[];
  faq?: { q: string; a: string }[];
  sources?: { title: string; url?: string }[];
  publishedAgoDays?: number;
};

const ARTICLES: ArticleSeed[] = [
  {
    title: "How Indian Startups Are Quietly Winning the B2B AI Race",
    category: "startups",
    author: "ananya",
    status: "PUBLISHED",
    isFeatured: true,
    isTrending: true,
    isEditorPick: true,
    tags: ["AI", "Startups", "Funding"],
    excerpt: "While consumer AI grabs headlines, a generation of Indian B2B startups is building profitable infrastructure that global enterprises now depend on.",
    publishedAgoDays: 2,
    takeaways: [
      "B2B AI startups in India are reaching profitability faster than consumer peers.",
      "Global enterprises are increasingly buying AI infrastructure from Indian teams.",
      "Talent density and lower burn rates are structural advantages.",
    ],
    body: `## Why B2B is the quiet story

For the last two years, most coverage of artificial intelligence in India has focused on consumer-facing chatbots and foundation-model hype. But the more durable story is happening one layer down, where small teams are selling infrastructure, evaluation tooling and domain-specific models to enterprises across the world.

Indian founders have a structural advantage here: deep engineering talent, significantly lower burn rates, and hard-won experience selling into cost-conscious global buyers.

## What the data shows

> The gap between consumer AI burn and B2B AI revenue is widening. Profitable B2B AI companies rarely make headlines — they just keep compounding.

A growing number of these companies are reaching \$5–15M in annual revenue with teams under 40 people. That would have been unusual three years ago.

## What founders get right

1. They pick a **vertical** instead of competing on raw model capability.
2. They treat **evaluation** as a product surface, not an afterthought.
3. They sell **outcomes**, not API calls.

## The risk ahead

The largest risk is not OpenAI or Google. It is concentration of buyer demand among a handful of enterprises. Founders who diversify their customer base early will compound; those who don't will discover pricing power they never had.`,
    faq: [
      { q: "Are Indian B2B AI startups profitable?", a: "A meaningful subset are, particularly those selling evaluation, observability and vertical infrastructure. Consumer AI startups are generally further from profitability due to compute costs." },
      { q: "Why is B2B quieter than consumer AI?", a: "B2B products are sold to a small number of buyers with long sales cycles. The work is less visible than consumer apps, but the revenue is often more durable." },
    ],
    sources: [
      { title: "Indian tech startup funding report 2024", url: "https://example.com/funding-report" },
      { title: "Enterprise AI adoption survey", url: "https://example.com/ai-survey" },
    ],
  },
  {
    title: "The Quiet Return of Value Investing in a Volatile Market",
    category: "finance",
    author: "devmehta",
    status: "PUBLISHED",
    isFeatured: true,
    isTrending: true,
    tags: ["Markets", "Personal Finance"],
    excerpt: "After years of growth-first narratives, disciplined value investing is back in fashion. Here is what changed and why it matters now.",
    publishedAgoDays: 4,
    takeaways: [
      "Rising cost of capital has restored the premium on cash-generating businesses.",
      "Quality value investing blends margin of safety with business durability.",
      "Patience and position sizing matter more than stock picking.",
    ],
    body: `## A decade of growth dominance

For most of the last decade, markets rewarded growth above almost everything else. Low interest rates made future cash flows look large in present-value terms, and unprofitable businesses could fund themselves cheaply.

That regime has shifted. With the cost of capital structurally higher, investors are re-learning an old lesson: a business that generates cash today is worth more than one that promises it tomorrow.

## What "quality value" actually means

Value investing is not buying cheap stocks. It is buying durable businesses at a discount to their intrinsic worth.

1. **Margin of safety** — buy below conservative estimates of value.
2. **Business durability** — prefer moats that survive recessions.
3. **Capital allocation** — leadership that reinvests sensibly.

> The best value investors are not contrarian for its own sake. They are patient, and they size positions so that being wrong is survivable.

## Practical guidance

- Keep a watchlist of 20–30 high-quality businesses.
- Act when price-to-value gaps widen, not on narrative.
- Rebalance ruthlessly when positions become overvalued.`,
    faq: [
      { q: "Is value investing better than growth investing?", a: "Neither is universally better. They perform differently across cycles. A blended approach suits most long-term investors." },
    ],
    sources: [{ title: "Annual letter to shareholders (example)", url: "https://example.com/letter" }],
  },
  {
    title: "Why Open-Source LLMs Are Closing the Gap Faster Than Expected",
    category: "technology",
    author: "priya",
    status: "PUBLISHED",
    isFeatured: true,
    tags: ["AI", "Open Source"],
    excerpt: "Six months ago the open-source gap looked structural. Today it looks tactical. What changed, and what it means for builders.",
    publishedAgoDays: 1,
    body: `## The shrinking gap

Open-source language models have closed the capability gap with closed models far faster than most analysts predicted. The reasons are partly technical and partly economic.

## Three forces

1. **Efficient training** — better data curation and training recipes, not just more compute.
2. **Distillation** — open models learn from outputs of larger closed models.
3. **Community fine-tuning** — thousands of practitioners adapt models to specific tasks.

## What it means

For most application developers, the practical question is no longer "which model is best?" but "which model is best **for my eval**?" Open models win when control, cost and privacy matter.

> The frontier will keep moving. But for the majority of real products, open models are already good enough.`,
  },
  {
    title: "The Four-Day Week Is Not a Perk — It Is an Operating Decision",
    category: "career",
    author: "ananya",
    status: "PUBLISHED",
    isTrending: true,
    tags: ["Remote Work", "Leadership", "Productivity"],
    excerpt: "Companies that treat the four-day week as a scheduling change fail. Those that treat it as an operating decision succeed.",
    publishedAgoDays: 6,
    body: `## Why most experiments fail

The four-day week gets framed as a benefit. That framing is wrong. It is a forcing function for better operating discipline.

When you remove a day, you expose every low-value meeting, every redundant approval, every status update that should have been a document.

## What works

- **Default to async.** Meetings become expensive, so they get shorter.
- **Measure outcomes, not hours.** 
- **Protect deep work.** Calendars get reorganised around focused blocks.

> The companies that succeed with a four-day week are not the ones that "allow" it. They are the ones that redesign work around it.`,
  },
  {
    title: "Electric Vehicles in India: The Infrastructure Bottleneck Nobody Talks About",
    category: "auto",
    author: "devmehta",
    status: "PUBLISHED",
    isFeatured: true,
    tags: ["EV", "Climate"],
    excerpt: "Vehicle supply is no longer the constraint. Charging infrastructure, grid capacity and financing are. A field guide for the next phase.",
    publishedAgoDays: 3,
    body: `## The shift in bottlenecks

Two years ago, the constraint in Indian EV adoption was vehicle supply. Today, vehicle supply is largely solved across two-wheelers and three-wheelers. The bottleneck has moved.

## Where the real problems are

1. **Charging density** — especially in apartment complexes and along highways.
2. **Grid capacity** — evening charging peaks stress local transformers.
3. **Financing** — lenders still price EV loans as if they were experimental.

> The next decade of EV adoption in India will be decided not by carmakers, but by discoms, municipal authorities and battery financiers.`,
  },
  {
    title: "The Science of Deep Work in an Age of Constant Interruption",
    category: "science",
    author: "priya",
    status: "PUBLISHED",
    tags: ["Productivity", "Mental Health"],
    excerpt: "Attention is a trainable resource. The research on deep work offers a practical playbook for the age of infinite notifications.",
    publishedAgoDays: 8,
    body: `## Why focus is harder

Every notification trains the brain to expect novelty. Over time, the cost of switching attention compounds.

## What the research shows

- Context switching carries a measurable cognitive cost.
- Focus improves with structured, device-free blocks.
- Sleep and exercise have outsized effects on attention.

> Attention is not a personality trait. It is a practice. And like any practice, it improves with design.`,
  },
  {
    title: "A Founder's Guide to Hiring Your First Ten Engineers",
    category: "startups",
    author: "ananya",
    status: "PUBLISHED",
    isEditorPick: true,
    tags: ["Startups", "Leadership", "Hiring"],
    excerpt: "Your first ten engineers set the culture, velocity and ceiling of your engineering org for years. A practical guide to getting it right.",
    publishedAgoDays: 10,
    body: `## The leverage of early hires

Your first ten engineers are not ten hires. They are ten culture decisions, ten velocity multipliers, ten future interview signals.

## Principles

1. **Optimise for slope, not pedigree.** Look for people who are clearly getting better fast.
2. **Hire generalists first, specialists later.** Early teams need range.
3. **Interview for ambiguity.** Can they make progress without a spec?

> The cost of a bad early hire is not the salary. It is the cultural debt and the senior's time it consumes.`,
  },
  {
    title: "Personal Finance for People Who Hate Personal Finance",
    category: "finance",
    author: "devmehta",
    status: "PUBLISHED",
    isTrending: true,
    tags: ["Personal Finance"],
    excerpt: "A short, opinionated guide for anyone who has been told to track every rupee and recoiled. The boring basics that actually work.",
    publishedAgoDays: 5,
    body: `## The three things that matter

Most personal finance advice is noise. Three things move the needle for 90% of people.

1. **Spend less than you earn.** Automate the gap.
2. **Invest the gap simply.** A low-cost index fund is enough.
3. **Protect the downside.** Term insurance and an emergency fund.

> You do not need a spreadsheet. You need a system that runs without you.`,
  },
  {
    title: "Slow Travel Is Not a Trend — It Is a Correction",
    category: "travel",
    author: "priya",
    status: "PUBLISHED",
    tags: ["Lifestyle"],
    excerpt: "After a decade of itinerary-stuffed travel, a quieter approach is taking hold. Here is what slow travel really means in practice.",
    publishedAgoDays: 12,
    body: `## The exhaustion of the checklist

For years, travel was optimised for coverage: as many cities, attractions and photo spots as possible. The result was a generation of travellers who returned more tired than they left.

## What slow travel actually means

Slow travel is not about duration. It is about depth.

1. **Stay longer in fewer places.**
2. **Walk instead of Uber.**
3. **Eat where locals queue.**

> The best souvenir is not a photo. It is a sense of having actually been somewhere.`,
  },
  {
    title: "What Climate Science Actually Says About 1.5°C",
    category: "science",
    author: "priya",
    status: "PUBLISHED",
    isFeatured: true,
    tags: ["Climate"],
    excerpt: "The 1.5°C target has become a slogan. The underlying science is more nuanced — and more useful — than the headlines suggest.",
    publishedAgoDays: 7,
    body: `## A threshold, not a cliff

The 1.5°C figure is often described as a hard limit. Scientists are more careful: it is a threshold beyond which risks compound, but there is no cliff at 1.51°C.

## What the science says

- Every fraction of a degree matters.
- Some impacts are non-linear; others are gradual.
- Adaptation and mitigation are both necessary.

> The goal of climate communication is not despair. It is calibrated urgency.`,
  },
  {
    title: "The Editor's View: How We Review Articles at The Editorial",
    category: "career",
    author: "devmehta",
    status: "DRAFT",
    tags: ["Leadership"],
    excerpt: "A look behind the curtain at our editorial review process — what we look for and why we reject.",
    body: `## What we look for

Every article that comes through our queue is read twice. The first read is for argument. The second is for craft.`,
  },
  {
    title: "The Case for Boring Technology in Fast-Moving Companies",
    category: "technology",
    author: "ananya",
    status: "SUBMITTED",
    tags: ["Product", "Open Source"],
    excerpt: "Choosing boring technology is not a lack of ambition. It is a strategy for compounding velocity over years.",
    body: `## Why boring wins

Boring technology is technology that has survived contact with reality. It has known failure modes, documented edges and a community that has already hit the wall you are about to hit.

## The hidden cost of novelty

Every new tool adds cognitive overhead. Teams that adopt five new technologies a year spend more time on plumbing than product.

> Choose boring technology for the 95% of your system that is not your differentiator. Spend your novelty budget where it actually matters.`,
  },
];

async function main() {
  console.log("Seeding database...");

  // Site settings
  await prisma.siteSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      siteName: "The Editorial",
      siteDescription: "Independent reporting and analysis across business, finance, technology, career and lifestyle.",
      defaultSeoTitle: "The Editorial — Insights across Business, Tech & More",
      defaultSeoDescription: "Independent reporting and analysis across business, finance, technology, career and lifestyle.",
      contactEmail: "hello@the-editorial.example.com",
      footerText: "© The Editorial. Independent journalism for the curious.",
      postsPerPage: 9,
    },
  });

  // Categories
  const catMap = new Map<string, string>();
  for (const c of CATEGORIES) {
    const parentId = c.parent ? catMap.get(c.parent) : undefined;
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { description: c.description, sortOrder: c.sortOrder, parentId },
      create: {
        name: c.name,
        slug: c.slug,
        description: c.description,
        sortOrder: c.sortOrder,
        parentId,
        status: "ACTIVE",
        seoTitle: `${c.name} — The Editorial`,
        seoDescription: c.description,
      },
    });
    catMap.set(c.slug, cat.id);
  }

  // Tags
  const tagMap = new Map<string, string>();
  for (const t of TAGS) {
    const slug = t.toLowerCase().replace(/\s+/g, "-");
    const tag = await prisma.tag.upsert({
      where: { slug },
      update: {},
      create: { name: t, slug },
    });
    tagMap.set(t, tag.id);
  }

  // Users
  const userMap = new Map<string, string>();
  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { role: u.role, status: "ACTIVE" },
      create: {
        email: u.email,
        name: u.name,
        username: u.username,
        passwordHash,
        role: u.role,
        status: "ACTIVE",
      },
    });
    userMap.set(u.username, user.id);

    // Create author profile for AUTHOR/EDITOR/ADMIN
    if (u.role !== "USER") {
      const slug = u.username;
      await prisma.author.upsert({
        where: { slug },
        update: {},
        create: {
          userId: user.id,
          displayName: u.name,
          slug,
          bio: `${u.name} writes for The Editorial on ${u.role === "ADMIN" ? "platform and product" : u.role === "EDITOR" ? "editorial standards and review" : "their beat"}.`,
          expertise: u.role === "AUTHOR" ? "Technology, Startups" : "Editorial",
          status: "ACTIVE",
          socialLinks: JSON.stringify({ twitter: "", linkedin: "" }),
        },
      });
    }
  }

  // Articles
  for (const a of ARTICLES) {
    const author = await prisma.author.findUnique({ where: { slug: a.author } });
    if (!author) { console.warn("author not found:", a.author); continue; }
    const category = await prisma.category.findUnique({ where: { slug: a.category } });
    if (!category) { console.warn("category not found:", a.category); continue; }

    const slug = a.title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
    const existing = await prisma.article.findUnique({ where: { slug } });
    if (existing) { console.log("skip existing:", slug); continue; }

    const publishedAt = a.publishedAgoDays ? new Date(Date.now() - a.publishedAgoDays * 86400_000) : null;
    const status = (a.status || "DRAFT") as any;

    const article = await prisma.article.create({
      data: {
        title: a.title,
        slug,
        excerpt: a.excerpt,
        content: a.body,
        authorId: author.id,
        categoryId: category.id,
        status,
        publishedAt: status === "PUBLISHED" ? publishedAt : null,
        isFeatured: a.isFeatured || false,
        isTrending: a.isTrending || false,
        isEditorPick: a.isEditorPick || false,
        takeaways: a.takeaways ? JSON.stringify(a.takeaways) : null,
        faq: a.faq ? JSON.stringify(a.faq) : null,
        sources: a.sources ? JSON.stringify(a.sources) : null,
        seoTitle: a.title.slice(0, 70),
        seoDescription: a.excerpt.slice(0, 160),
      },
    });

    // tags
    if (a.tags) {
      for (const t of a.tags) {
        const tagId = tagMap.get(t);
        if (tagId) {
          await prisma.articleTag.create({ data: { articleId: article.id, tagId } }).catch(() => {});
        }
      }
    }
    console.log("created:", slug, "→", status);
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
