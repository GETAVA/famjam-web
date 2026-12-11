import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { createClient } from "@/lib/supabase/server";
import type { Message } from "@/lib/types";
import { ChatRoom } from "./ChatRoom";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.chat };
}

export default async function ChatPage() {
  const { family, me } = await requireFamily();
  const members = await getFamilyMembers(family.id);
  const supabase = await createClient();
  const { data } = await supabase
    .from("messages")
    .select("id, family_id, author_id, body, created_at")
    .eq("family_id", family.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const messages = ((data ?? []) as Message[]).reverse();

  return (
    <ChatRoom
      familyId={family.id}
      familyName={family.name}
      me={{ id: me.id }}
      members={members.map((m) => ({ id: m.id, name: m.display_name, color: m.avatar_color, url: m.avatar_url ?? null, icon: m.avatar_icon }))}
      initial={messages}
    />
  );
}
