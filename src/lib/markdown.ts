// Lightweight markdown -> HTML renderer (no external deps).
// Supports: headings ##/###, bold **, italic *, links, images, lists,
// blockquotes, hr, code fences, inline code, paragraphs, tables.

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inline(text: string): string {
  let t = escapeHtml(text);
  // images ![alt](url)
  t = t.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (_m, alt, url, title) =>
      `<img src="${url}" alt="${alt}"${title ? ` title="${title}"` : ""} loading="lazy" class="rounded-lg my-4 w-full" />`
  );
  // links [text](url)
  t = t.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (_m, txt, url, title) =>
      `<a href="${url}"${title ? ` title="${title}"` : ""} rel="noopener noreferrer${url.startsWith("http") ? " nofollow" : ""}" class="text-emerald-700 underline underline-offset-2 hover:text-emerald-900">${txt}</a>`
  );
  // bold
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  // italic
  t = t.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  t = t.replace(/_([^_]+)_/g, "<em>$1</em>");
  // inline code
  t = t.replace(
    /`([^`]+)`/g,
    '<code class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-[0.875em] font-mono">$1</code>'
  );
  return t;
}

export function renderMarkdown(md: string): string {
  if (!md) return "";
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;
  let inUl = false;
  let inOl = false;
  let inQuote = false;

  const closeLists = () => {
    if (inUl) { out.push("</ul>"); inUl = false; }
    if (inOl) { out.push("</ol>"); inOl = false; }
  };
  const closeQuote = () => {
    if (inQuote) { out.push("</blockquote>"); inQuote = false; }
  };

  while (i < lines.length) {
    let line = lines[i];

    // code fence
    if (/^```/.test(line.trim())) {
      closeLists(); closeQuote();
      const lang = line.trim().replace(/^```/, "").trim();
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        code.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      out.push(
        `<pre class="my-4 p-4 rounded-lg bg-slate-900 text-slate-100 overflow-x-auto text-sm"><code${lang ? ` class="language-${escapeHtml(lang)}"` : ""}>${escapeHtml(code.join("\n"))}</code></pre>`
      );
      continue;
    }

    // hr
    if (/^\s*([-*_])\1\1[-*_\s]*$/.test(line)) {
      closeLists(); closeQuote();
      out.push('<hr class="my-6 border-slate-200" />');
      i++;
      continue;
    }

    // headings
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      closeLists(); closeQuote();
      const level = h[1].length;
      const id = slugifyHeading(h[2]);
      const sizes = ["text-3xl", "text-2xl", "text-xl", "text-lg", "text-base", "text-sm"];
      out.push(`<h${level} id="${id}" class="${sizes[level - 1]} font-bold mt-8 mb-3 text-slate-900 scroll-mt-24">${inline(h[2])}</h${level}>`);
      i++;
      continue;
    }

    // blockquote
    if (/^>\s?/.test(line)) {
      closeLists();
      if (!inQuote) { out.push('<blockquote class="my-4 pl-4 border-l-4 border-emerald-500 italic text-slate-700">'); inQuote = true; }
      out.push(`<p>${inline(line.replace(/^>\s?/, ""))}</p>`);
      i++;
      continue;
    } else {
      closeQuote();
    }

    // unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      if (inOl) { out.push("</ol>"); inOl = false; }
      if (!inUl) { out.push('<ul class="my-4 ml-6 list-disc space-y-1.5 text-slate-700">'); inUl = true; }
      out.push(`<li>${inline(line.replace(/^\s*[-*+]\s+/, ""))}</li>`);
      i++;
      continue;
    }
    // ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      if (inUl) { out.push("</ul>"); inUl = false; }
      if (!inOl) { out.push('<ol class="my-4 ml-6 list-decimal space-y-1.5 text-slate-700">'); inOl = true; }
      out.push(`<li>${inline(line.replace(/^\s*\d+\.\s+/, ""))}</li>`);
      i++;
      continue;
    }

    // table (simple: header | sep | rows)
    if (/\|/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
      closeLists(); closeQuote();
      const header = line.split("|").map((c) => c.trim()).filter(Boolean);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && /\|/.test(lines[i]) && lines[i].trim() !== "") {
        rows.push(lines[i].split("|").map((c) => c.trim()).filter((_, idx, arr) => !(idx === 0 && arr[0] === "") && !(idx === arr.length - 1 && arr[arr.length - 1] === "")));
        i++;
      }
      out.push('<div class="my-4 overflow-x-auto"><table class="w-full text-sm border-collapse">');
      out.push("<thead><tr>" + header.map((c) => `<th class="border border-slate-200 bg-slate-50 px-3 py-2 text-left font-semibold">${inline(c)}</th>`).join("") + "</tr></thead>");
      out.push("<tbody>" + rows.map((r) => "<tr>" + r.map((c) => `<td class="border border-slate-200 px-3 py-2">${inline(c)}</td>`).join("") + "</tr>").join("") + "</tbody>");
      out.push("</table></div>");
      continue;
    }

    // blank line
    if (line.trim() === "") {
      closeLists();
      i++;
      continue;
    }

    // paragraph (accumulate consecutive non-empty, non-special lines)
    closeLists();
    const para: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^#{1,6}\s/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^```/.test(lines[i].trim()) &&
      !/^\s*([-*_])\1\1[-*_\s]*$/.test(lines[i])
    ) {
      para.push(lines[i]);
      i++;
    }
    out.push(`<p class="my-4 leading-relaxed text-slate-700">${inline(para.join(" "))}</p>`);
  }
  closeLists(); closeQuote();
  return out.join("\n");
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Extract H2/H3 headings for table of contents.
export function extractToc(md: string): { level: number; text: string; id: string }[] {
  const toc: { level: number; text: string; id: string }[] = [];
  const lines = md.split("\n");
  let inCode = false;
  for (const line of lines) {
    if (/^```/.test(line.trim())) { inCode = !inCode; continue; }
    if (inCode) continue;
    const m = line.match(/^(#{2,3})\s+(.*)$/);
    if (m) {
      toc.push({
        level: m[1].length,
        text: m[2].replace(/[*_`]/g, ""),
        id: slugifyHeading(m[2]),
      });
    }
  }
  return toc;
}
