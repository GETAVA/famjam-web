"use server";

import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { getUser, requireFamily } from "@/lib/family";
import { getLang } from "@/lib/i18n/server";
import { challengeWeeks } from "@/lib/challenge";
import { DEFAULT_PREFS, NOTIF_KINDS, notifyFamily, sendToUser, snippet, type Prefs } from "@/lib/push";

// ---------- This phone's notification subscription ----------

type BrowserSub = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function savePushSubscription(sub: BrowserSub): Promise<{ ok: boolean }> {
  const user = await getUser();
  if (!user || !sub.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) return { ok: false };
  const supabase = await createClient();
  // A phone that was used by someone else before belongs to this person now.
  await adminClient()?.from("push_subscriptions").delete().eq("endpoint", sub.endpoint).neq("user_id", user.id);
  const { error } = await supabase.from("push_subscriptions").upsert({
    endpoint: sub.endpoint,
    user_id: user.id,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
    lang: await getLang(),
  });
  return { ok: !error };
}

export async function removePushSubscription(endpoint: string) {
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

export async function sendTestNotification(): Promise<{ ok: boolean }> {
  const user = await getUser();
  if (!user || !adminClient()) return { ok: false };
  await sendToUser(user.id, (t) => ({ title: t.notif.testTitle, body: t.notif.test, url: "/family", tag: "test" }));
  return { ok: true };
}

// ---------- Settings ----------

export async function saveNotificationPrefs(input: Prefs): Promise<{ ok: boolean }> {
  const user = await getUser();
  if (!user) return { ok: false };
  const hour = (h: number) => (Number.isInteger(h) && h >= 0 && h <= 23 ? h : 8);
  const row: Record<string, unknown> = {
    user_id: user.id,
    mode: ["always", "hours", "off"].includes(input.mode) ? input.mode : "always",
    start_hour: hour(input.start_hour),
    end_hour: hour(input.end_hour),
    updated_at: new Date().toISOString(),
  };
  for (const k of NOTIF_KINDS) row[k] = typeof input[k] === "boolean" ? input[k] : DEFAULT_PREFS[k];
  const supabase = await createClient();
  const { error } = await supabase.from("notification_prefs").upsert(row);
  return { ok: !error };
}

// ---------- Chat: called right after someone sends a message ----------

export async function notifyChatMessage(messageId: string) {
  const user = await getUser();
  if (!user) return;
  const { family, me } = await requireFamily();
  const supabase = await createClient();
  const { data: m } = await supabase
    .from("messages")
    .select("id, family_id, author_id, kind, body")
    .eq("id", messageId)
    .maybeSingle();
  if (!m || m.author_id !== me.id || m.family_id !== family.id) return;
  const name = me.display_name;
  after(() =>
    notifyFamily({
      familyId: family.id,
      kind: "chat",
      exceptUserId: user.id,
      build: (t) => ({
        title: family.name,
        body:
          m.kind === "sticker" ? t.notif.chatSticker(name) : m.kind === "photo" ? t.notif.chatPhoto(name) : t.notif.chatText(name, snippet(m.body)),
        url: "/chat",
        tag: `chat-${family.id}`,
        group: t.notif.chatGroup(family.name),
      }),
    }),
  );
}

// ---------- Games: "Let's play!" ----------

export async function nudgeFamily(): Promise<{ ok: boolean; limited?: boolean }> {
  const user = await getUser();
  const db = adminClient();
  if (!user || !db) return { ok: false };
  const { family, me } = await requireFamily();
  const since = new Date(Date.now() - 20 * 3600 * 1000).toISOString();
  const { count } = await db
    .from("game_nudges")
    .select("id", { count: "exact", head: true })
    .eq("member_id", me.id)
    .gte("created_at", since);
  if ((count ?? 0) > 0) return { ok: false, limited: true };
  await db.from("game_nudges").insert({ family_id: family.id, member_id: me.id });
  const week = challengeWeeks(new Date(), "en", family.kind).current;
  after(() =>
    notifyFamily({
      familyId: family.id,
      kind: "games",
      exceptUserId: user.id,
      build: (t) => ({
        title: t.notif.nudgeTitle,
        body: t.notif.nudge(me.display_name, t.lang === "es" ? challengeWeeks(new Date(), "es", family.kind).current.prompt : week.prompt),
        url: "/games",
        tag: `games-${family.id}`,
      }),
    }),
  );
  return { ok: true };
}
