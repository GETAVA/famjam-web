// Where new people come from. Links posted on social media carry a tag, e.g.
//   joinfamjam.com/?src=tiktok&c=whatis
// (utm_source / utm_campaign / utm_content work too). The tag is kept in a
// cookie, counted as a link visit, and saved on the account when someone signs up.

export const SOURCE_COOKIE = "fj_src";
export const SOURCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type Attribution = { source: string; campaign: string | null; content: string | null };

const clean = (v: string | null | undefined, max: number) => {
  const s = (v ?? "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, max);
  return s || null;
};

/** Reads ?src= (or utm_source) and friends from a URL. Null when the link isn't tagged. */
export function attributionFromParams(sp: URLSearchParams): Attribution | null {
  const source = clean(sp.get("src") ?? sp.get("utm_source"), 40);
  if (!source) return null;
  return {
    source,
    campaign: clean(sp.get("c") ?? sp.get("utm_campaign"), 60),
    content: clean(sp.get("v") ?? sp.get("utm_content"), 60),
  };
}

export function encodeAttribution(a: Attribution): string {
  return [a.source, a.campaign ?? "", a.content ?? ""].join("|");
}

export function decodeAttribution(v: string | undefined): Attribution | null {
  if (!v) return null;
  const [s, c, k] = v.split("|");
  const source = clean(s, 40);
  return source ? { source, campaign: clean(c, 60), content: clean(k, 60) } : null;
}

/** Link previews and crawlers shouldn't count as visits. */
export function isBot(userAgent: string | null): boolean {
  return /bot|crawl|spider|preview|facebookexternalhit|slurp|headless|lighthouse|vercel/i.test(userAgent ?? "");
}

const LABELS: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  ig: "Instagram",
  facebook: "Facebook",
  fb: "Facebook",
  family_invite: "Family invite link",
  direct: "Typed in / no tag",
  unknown: "Before tracking started",
};

export const sourceLabel = (s: string) => LABELS[s] ?? s.charAt(0).toUpperCase() + s.slice(1);
