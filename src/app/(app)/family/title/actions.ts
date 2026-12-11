"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireFamily } from "@/lib/family";
import { notifyFamily } from "@/lib/push";
import { titleLine } from "@/lib/titles";

export type TitleState = { error?: string };

async function apply(memberId: string, title: string | null) {
  const { family, me } = await requireFamily();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_title", { p_member: memberId, p_title: title ?? "" });
  if (error) return false;
  // Tell the person when someone else gives them a title.
  if (memberId !== me.id && title) {
    const { data: target } = await supabase.from("family_members").select("user_id").eq("id", memberId).maybeSingle();
    const uid = target?.user_id as string | null | undefined;
    if (uid) {
      after(() =>
        notifyFamily({
          familyId: family.id,
          kind: "games",
          onlyUserIds: [uid],
          build: (t) => ({
            title: family.name,
            body: t.notif.titled(me.display_name, titleLine(title, t.lang) ?? ""),
            url: "/family",
            tag: `title-${memberId}`,
          }),
        }),
      );
    }
  }
  revalidatePath("/", "layout");
  return true;
}

export async function setTitleAction(formData: FormData) {
  const memberId = String(formData.get("memberId"));
  const title = String(formData.get("title") ?? "") || null;
  await apply(memberId, title);
  redirect("/family");
}

export async function addCustomTitleAction(_prev: TitleState, formData: FormData): Promise<TitleState> {
  const { family, me } = await requireFamily();
  const memberId = String(formData.get("memberId"));
  const label = String(formData.get("label") ?? "").trim().replace(/\s+/g, " ").slice(0, 30);
  if (!label) return {};
  const supabase = await createClient();
  // Saving it for the group can fail if it already exists; it's still used for this person.
  await supabase.from("group_titles").insert({ family_id: family.id, label, created_by: me.id });
  if (!(await apply(memberId, `c:${label}`))) return { error: "failed" };
  redirect("/family");
}

export async function deleteCustomTitleAction(formData: FormData) {
  await requireFamily();
  const supabase = await createClient();
  await supabase.from("group_titles").delete().eq("id", String(formData.get("id")));
  revalidatePath("/family/title");
}
