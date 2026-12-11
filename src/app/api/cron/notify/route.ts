import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient } from "@/lib/supabase/admin";
import { challengeWeeks } from "@/lib/challenge";
import { DEFAULT_PREFS, inWindow, localHour, notifyFamily, pushConfigured, sendToUser, type Prefs } from "@/lib/push";
import type { Dict } from "@/lib/i18n";

// Runs every hour (see vercel.json "schedules"):
//  1. Sends one summary to people whose chosen notification hours just started,
//     covering what they missed while notifications were paused.
//  2. Monday morning: "New photo challenge". Sunday morning: "Last day!".

export const dynamic = "force-dynamic";
const TZ = "America/Chicago";

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = adminClient();
  if (!db || !pushConfigured()) return Response.json({ skipped: "notifications not configured" });
  const summaries = await flushHeld(db);
  const challenge = await weeklyChallenge(db);
  return Response.json({ summaries, challenge });
}

export const GET = handle;
export const POST = handle;

type Held = { id: number; user_id: string; family_id: string; kind: string };

async function flushHeld(db: SupabaseClient) {
  const { data } = await db.from("held_notifications").select("id, user_id, family_id, kind").limit(5000);
  const rows = (data ?? []) as Held[];
  if (!rows.length) return 0;
  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const [{ data: prefs }, { data: profiles }, { data: fams }] = await Promise.all([
    db.from("notification_prefs").select("*").in("user_id", userIds),
    db.from("user_profiles").select("user_id, timezone").in("user_id", userIds),
    db.from("families").select("id, name").in("id", [...new Set(rows.map((r) => r.family_id))]),
  ]);
  const prefsBy = new Map((prefs ?? []).map((p) => [p.user_id as string, { ...DEFAULT_PREFS, ...p } as Prefs]));
  const tzBy = new Map((profiles ?? []).map((p) => [p.user_id as string, p.timezone as string | null]));
  const nameBy = new Map((fams ?? []).map((f) => [f.id as string, f.name as string]));

  let sent = 0;
  for (const uid of userIds) {
    const mine = rows.filter((r) => r.user_id === uid);
    const p = prefsBy.get(uid) ?? DEFAULT_PREFS;
    if (p.mode !== "off") {
      if (!inWindow(p, localHour(tzBy.get(uid)))) continue; // still their quiet time
      const byFamily = new Map<string, Record<string, number>>();
      for (const r of mine) {
        const counts = byFamily.get(r.family_id) ?? {};
        counts[r.kind] = (counts[r.kind] ?? 0) + 1;
        byFamily.set(r.family_id, counts);
      }
      for (const [familyId, counts] of byFamily) {
        await sendToUser(uid, (t) => ({
          title: nameBy.get(familyId) ?? "FamJam",
          body: t.notif.summary(listParts(t, counts)),
          url: "/home",
          tag: `summary-${familyId}`,
        }));
        sent++;
      }
    }
    await db.from("held_notifications").delete().in("id", mine.map((r) => r.id));
  }
  return sent;
}

function listParts(t: Dict, counts: Record<string, number>) {
  const order = ["posts", "chat", "joins", "comments", "hearts", "games"];
  const parts = order.filter((k) => counts[k]).map((k) => t.notif.parts[k]!(counts[k]!));
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} ${t.notif.and} ${parts.at(-1)}` : (parts[0] ?? "");
}

/** Records a scheduled send once; false if it already happened. */
async function once(db: SupabaseClient, key: string) {
  const { error } = await db.from("notification_runs").insert({ key });
  return !error;
}

async function weeklyChallenge(db: SupabaseClient) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", hourCycle: "h23" })
    .formatToParts(now)
    .reduce<Record<string, string>>((a, p) => ((a[p.type] = p.value), a), {});
  const hour = Number(parts.hour);
  if (hour < 10 || hour > 11) return null;
  const week = challengeWeeks(now);
  let key: string | null = null;
  let build: ((t: Dict, kind: "family" | "friends") => { title: string; body: string }) | null = null;
  const prompt = (t: Dict, kind: "family" | "friends") => challengeWeeks(now, t.lang, kind).current.prompt;
  if (parts.weekday === "Mon") {
    key = `challenge-new-${week.current.key}`;
    build = (t, k) => ({ title: t.notif.challengeNewTitle, body: t.notif.challengeNew(prompt(t, k)) });
  } else if (parts.weekday === "Sun") {
    key = `challenge-last-${week.current.key}`;
    build = (t, k) => ({ title: t.notif.challengeLastTitle, body: t.notif.challengeLast(prompt(t, k)) });
  }
  if (!key || !build || !(await once(db, key))) return null;
  const withKind = await db.from("families").select("id, kind");
  const families = withKind.error ? (await db.from("families").select("id")).data : withKind.data;
  for (const f of families ?? []) {
    const k = (f as { kind?: string }).kind === "friends" ? "friends" : "family";
    await notifyFamily({
      familyId: f.id as string,
      kind: "games",
      build: (t) => ({ ...build!(t, k), url: "/games", tag: `challenge-${week.current.key}` }),
    });
  }
  return key;
}
