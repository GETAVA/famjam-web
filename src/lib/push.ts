import "server-only";
import webpush from "web-push";
import { adminClient } from "./supabase/admin";
import { dict, isLang, withKind, type Dict, type Lang } from "./i18n";

// Sending phone notifications ("web push") to family members, honoring each
// person's settings: always / only between certain hours / off, and per type.

import { DEFAULT_PREFS, NOTIF_KINDS, type NotifKind, type Prefs } from "./push-types";
export { DEFAULT_PREFS, NOTIF_KINDS, type NotifKind, type Prefs };

/** What the phone shows. `group` lets several chat messages collapse into one banner. */
export type Notice = { title: string; body: string; url: string; tag?: string; group?: string };

let vapidReady: boolean | undefined;
function vapid(): boolean {
  if (vapidReady !== undefined) return vapidReady;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (vapidReady = false);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:hello@joinfamjam.com", pub, priv);
  return (vapidReady = true);
}

export function pushConfigured() {
  return vapid() && adminClient() !== null;
}

/** The hour (0–23) right now in a time zone. */
export function localHour(timezone: string | null | undefined, now = new Date()): number {
  try {
    return Number(
      new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: timezone || "America/Chicago" }).format(now),
    );
  } catch {
    return Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Chicago" }).format(now));
  }
}

/** Whether a person wants notifications at this moment (ignoring the type). */
export function inWindow(p: Prefs, hour: number): boolean {
  if (p.mode === "off") return false;
  if (p.mode === "always") return true;
  if (p.start_hour === p.end_hour) return true;
  return p.start_hour < p.end_hour
    ? hour >= p.start_hour && hour < p.end_hour
    : hour >= p.start_hour || hour < p.end_hour; // e.g. 20:00 → 02:00
}

type Sub = { endpoint: string; p256dh: string; auth: string; lang: string; user_id: string };

/** Sends to every phone a person turned notifications on for. Removes phones that are gone. */
export async function sendToUser(userId: string, build: (t: Dict) => Notice, subs?: Sub[]) {
  const db = adminClient();
  if (!db || !vapid()) return;
  const list =
    subs ??
    (((await db.from("push_subscriptions").select("endpoint, p256dh, auth, lang, user_id").eq("user_id", userId)).data ?? []) as Sub[]);
  await Promise.all(
    list.map(async (s) => {
      const lang: Lang = isLang(s.lang) ? s.lang : "en";
      const n = build(dict(lang));
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(n),
          { TTL: 60 * 60 * 24, urgency: "normal" },
        );
        await db.from("push_subscriptions").update({ last_used_at: new Date().toISOString() }).eq("endpoint", s.endpoint);
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        else console.error("push failed", code, (e as Error).message);
      }
    }),
  );
}

/**
 * Notifies the adults in a family (or just `onlyUserIds`), except `exceptUserId`.
 * People outside their chosen hours get it later as part of a summary.
 */
export async function notifyFamily(opts: {
  familyId: string;
  kind: NotifKind;
  exceptUserId?: string;
  onlyUserIds?: string[];
  build: (t: Dict) => Notice;
}) {
  const db = adminClient();
  if (!db || !vapid()) return;
  try {
    let q = db.from("family_members").select("user_id").eq("family_id", opts.familyId).not("user_id", "is", null);
    if (opts.onlyUserIds) q = q.in("user_id", opts.onlyUserIds);
    const { data: rows } = await q;
    const userIds = [...new Set((rows ?? []).map((r) => r.user_id as string))].filter((u) => u !== opts.exceptUserId);
    if (userIds.length === 0) return;

    const { data: fam } = await db.from("families").select("kind").eq("id", opts.familyId).maybeSingle();
    const spaceKind = (fam as { kind?: string } | null)?.kind === "friends" ? "friends" : "family";
    // Tapping the notification opens the right family or group, whichever one is on screen.
    const build = (t: Dict) => {
      const n = opts.build(withKind(t, spaceKind));
      return { ...n, url: `/switch/${opts.familyId}?to=${encodeURIComponent(n.url)}` };
    };

    const [{ data: subs }, { data: prefs }, { data: profiles }] = await Promise.all([
      db.from("push_subscriptions").select("endpoint, p256dh, auth, lang, user_id").in("user_id", userIds),
      db.from("notification_prefs").select("*").in("user_id", userIds),
      db.from("user_profiles").select("user_id, timezone").in("user_id", userIds),
    ]);
    const subsBy = new Map<string, Sub[]>();
    for (const s of (subs ?? []) as Sub[]) subsBy.set(s.user_id, [...(subsBy.get(s.user_id) ?? []), s]);
    const prefsBy = new Map((prefs ?? []).map((p) => [p.user_id as string, { ...DEFAULT_PREFS, ...p } as Prefs]));
    const tzBy = new Map((profiles ?? []).map((p) => [p.user_id as string, p.timezone as string | null]));

    const held: { user_id: string; family_id: string; kind: NotifKind }[] = [];
    await Promise.all(
      userIds.map(async (uid) => {
        const mine = subsBy.get(uid);
        if (!mine?.length) return;
        const p = prefsBy.get(uid) ?? DEFAULT_PREFS;
        if (p.mode === "off" || !p[opts.kind]) return;
        if (!inWindow(p, localHour(tzBy.get(uid)))) {
          held.push({ user_id: uid, family_id: opts.familyId, kind: opts.kind });
          return;
        }
        await sendToUser(uid, build, mine);
      }),
    );
    if (held.length) await db.from("held_notifications").insert(held);
  } catch (e) {
    console.error("notifyFamily failed", (e as Error).message);
  }
}

/** Shortens text for a notification line. */
export const snippet = (s: string, max = 90) => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
};
