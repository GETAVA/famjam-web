// Grouping a family's photos and videos into months and "on this day" memories.
// Dates use Central time, like the weekly photo challenge.

const TZ = "America/Chicago";

export type MemoryItem = {
  id: string;
  post_id: string;
  storage_path: string;
  kind: "image" | "video";
  created_at: string;
  author_id: string;
  body: string;
};

/** { y: 2026, m: 12, d: 10 } for a timestamp, in Central time. */
export function centralDate(iso: string | Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(typeof iso === "string" ? new Date(iso) : iso)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  return { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day) };
}

/** "2026-12" */
export function monthKey(iso: string | Date): string {
  const { y, m } = centralDate(iso);
  return `${y}-${String(m).padStart(2, "0")}`;
}

/** "2026-12" → "December" (or "December 2025" when it isn't this year). */
export function monthLabel(key: string, locale = "en-US", now = new Date()): string {
  const [y, m] = key.split("-").map(Number);
  const name = new Date(Date.UTC(y!, m! - 1, 15)).toLocaleDateString(locale, { month: "long", timeZone: "UTC" });
  return y === centralDate(now).y ? name : `${name} ${y}`;
}

export function isMonthKey(v: string | undefined): v is string {
  return Boolean(v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v));
}

/** Months that have photos, newest first, with their items (newest first). */
export function groupByMonth(items: MemoryItem[]): { key: string; items: MemoryItem[] }[] {
  const map = new Map<string, MemoryItem[]>();
  for (const it of items) {
    const k = monthKey(it.created_at);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(it);
  }
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([key, list]) => ({ key, items: list }));
}

/** Posts from this calendar day in earlier years, newest first: one entry per post. */
export function onThisDay(items: MemoryItem[], now = new Date()) {
  const today = centralDate(now);
  const seen = new Set<string>();
  const out: { item: MemoryItem; yearsAgo: number }[] = [];
  for (const it of items) {
    const d = centralDate(it.created_at);
    if (d.m === today.m && d.d === today.d && d.y < today.y && !seen.has(it.post_id)) {
      seen.add(it.post_id);
      out.push({ item: it, yearsAgo: today.y - d.y });
    }
  }
  return out;
}
