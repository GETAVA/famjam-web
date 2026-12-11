// Language helpers usable anywhere (no server-only imports here).
import { en, type Dict } from "./en";
import { es } from "./es";
import { GROUP_EN, GROUP_ES } from "./groups";

export type Lang = "en" | "es";
export type { Dict };
export const LANG_COOKIE = "fj_lang";
export const DICTS: Record<Lang, Dict> = { en, es };

export const isLang = (v: unknown): v is Lang => v === "en" || v === "es";
export const dict = (lang: Lang): Dict => DICTS[lang];

function merge<T>(base: T, over: unknown): T {
  if (!over || typeof over !== "object") return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    const b = out[k];
    out[k] = v && typeof v === "object" && !Array.isArray(v) && b && typeof b === "object" ? merge(b, v) : v;
  }
  return out as T;
}

const GROUP_DICTS: Partial<Record<Lang, Dict>> = {};

/** The text for a space: friend groups say "group" where families say "family". */
export function withKind(t: Dict, kind: "family" | "friends" | null | undefined): Dict {
  if (kind !== "friends") return t;
  return (GROUP_DICTS[t.lang] ??= merge(t, t.lang === "es" ? GROUP_ES : GROUP_EN));
}

/** Picks Spanish when the phone or browser lists Spanish first. */
export function langFromAcceptLanguage(header: string | null | undefined): Lang {
  const first = (header ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("es") ? "es" : "en";
}

/** "hace 2 horas" / "2 hours ago", or a date for older things. */
export function timeAgo(iso: string, t: Dict, now = Date.now()): string {
  const rtf = new Intl.RelativeTimeFormat(t.locale, { numeric: "auto" });
  const diffSec = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 45) return t.time.justNow;
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diffSec / 86400), "day");
  return new Date(iso).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric" });
}

/** Turns the database's error codes into a sentence in the person's language. */
export function friendlyError(message: string | undefined, t: Dict): string {
  if (!message) return t.errors.generic;
  if (message.includes("FAMILY_FULL")) return t.errors.familyFull;
  if (message.includes("FAMILY_LIMIT")) return t.errors.familyLimit;
  if (message.includes("INVITE_NOT_FOUND")) return t.errors.inviteNotFound;
  if (message.includes("NOT_SIGNED_IN")) return t.errors.notSignedIn;
  if (message.includes("NOT_ADMIN")) return t.errors.notAdmin;
  return t.errors.generic;
}
