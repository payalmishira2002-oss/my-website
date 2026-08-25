// Calculate reading time from markdown content.
// Average adult reading speed ~ 220 wpm for non-fiction.
export function calculateReadingTime(content: string): number {
  const text = content
    .replace(/```[\s\S]*?```/g, " ") // code blocks
    .replace(/[#>*_`~\-]/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
