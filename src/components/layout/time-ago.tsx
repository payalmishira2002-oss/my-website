"use client";

import { useEffect, useState } from "react";

/**
 * Renders a relative time string ("2h ago", "just now", etc.).
 * To avoid SSR/CSR hydration mismatches (Date.now() differs between
 * server render and client hydration), we render a stable absolute
 * date on the server and only switch to the relative form after mount.
 */
export function TimeAgo({
  date,
  className,
}: {
  date: Date | string | null | undefined;
  className?: string;
}) {
  // Render a stable absolute date until mounted; switch to relative after.
  const stable = formatAbsolute(date);
  const [label, setLabel] = useState<string>(stable);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLabel(formatRelative(date));
    const id = setInterval(() => setLabel(formatRelative(date)), 60_000);
    return () => clearInterval(id);
  }, [date]);

  return <span className={className} suppressHydrationWarning>{label}</span>;
}

function toDate(date: Date | string | null | undefined): Date | null {
  if (!date) return null;
  return typeof date === "string" ? new Date(date) : date;
}

function formatAbsolute(date: Date | string | null | undefined): string {
  const d = toDate(date);
  if (!d) return "";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatRelative(date: Date | string | null | undefined): string {
  const d = toDate(date);
  if (!d) return "";
  const diff = Date.now() - d.getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  if (day < 30) return `${Math.floor(day / 7)}w ago`;
  return formatAbsolute(d);
}
