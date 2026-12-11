import type { Metadata } from "next";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import type { FamilySticker, Message } from "@/lib/types";
import { getT } from "@/lib/i18n/server";
import { ChatRoom } from "./ChatRoom";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.chat };
}

export default async function ChatPage() {
  const { family, me } = await requireFamily();
  const members = await getFamilyMembers(family.id);
  const supabase = await createClient();
  const [{ data: rows, error }, { data: stickerRows }] = await Promise.all([
    supabase
      .from("messages")
      .select("id, family_id, author_id, body, kind, sticker, media_path, created_at")
      .eq("family_id", family.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("family_stickers")
      .select("id, storage_path, label, created_by")
      .eq("family_id", family.id)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  let data = rows as Message[] | null;
  if (error) {
    // The stickers/photos database update hasn't been run yet: show plain text messages.
    const { data: plain } = await supabase
      .from("messages")
      .select("id, family_id, author_id, body, created_at")
      .eq("family_id", family.id)
      .order("created_at", { ascending: false })
      .limit(100);
    data = (plain ?? []).map((m) => ({ ...m, kind: "text", sticker: null, media_path: null })) as Message[];
  }
  const messages = (data ?? []).reverse();

  // Private photos and stickers: short-lived links for this visit.
  const paths = [
    ...new Set([...messages.map((m) => m.media_path), ...(stickerRows ?? []).map((s) => s.storage_path as string)].filter(Boolean) as string[]),
  ];
  const urls: Record<string, string> = {};
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60 * 6);
    signed?.forEach((s) => s.path && s.signedUrl && (urls[s.path] = s.signedUrl));
  }
  const stickers: FamilySticker[] = (stickerRows ?? []).map((s) => ({
    id: s.id as string,
    path: s.storage_path as string,
    url: urls[s.storage_path as string] ?? null,
    label: (s.label as string | null) ?? null,
    created_by: (s.created_by as string | null) ?? null,
  }));

  return (
    <ChatRoom
      familyId={family.id}
      familyName={family.name}
      me={{ id: me.id }}
      members={members.map((m) => ({ id: m.id, name: m.display_name, color: m.avatar_color, url: m.avatar_url ?? null, icon: m.avatar_icon, title: m.title ?? null }))}
      initial={messages}
      initialUrls={urls}
      initialStickers={stickers}
      isFamilyAdmin={me.role === "admin"}
    />
  );
}
