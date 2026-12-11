"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { getMemberships, requireFamily, setActiveFamilyCookie } from "@/lib/family";
import { removeFamilyFiles, removeUnreferenced, sharedPaths } from "@/lib/cleanup";
import { friendlyError } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";

export type LeaveState = { error?: string };

/** After leaving: go to another family if there is one, otherwise start fresh. */
async function goSomewhere(leftFamilyId: string): Promise<never> {
  const other = (await getMemberships()).find((m) => m.family_id !== leftFamilyId);
  if (other) {
    await setActiveFamilyCookie(other.family_id);
    redirect("/home");
  }
  redirect("/welcome");
}

export async function leaveAction(_prev: LeaveState, formData: FormData): Promise<LeaveState> {
  const t = await getT();
  const { family, me } = await requireFamily();
  const choice = String(formData.get("choice") ?? "");
  if (choice !== "keep" && choice !== "remove") return { error: t.leave.chooseOne };
  const supabase = await createClient();
  const db = adminClient();

  let paths: string[] = [];
  if (choice === "remove") {
    if (db) paths = await sharedPaths(db, me.id);
    await supabase.from("family_stickers").delete().eq("created_by", me.id);
  }
  const { error } = await supabase.rpc("leave_family", { p_family: family.id, p_keep: choice === "keep" });
  if (error) {
    if (error.message.includes("ADMIN_MUST_TRANSFER")) return { error: t.leave.errTransferFirst };
    return { error: friendlyError(error.message, t) };
  }
  if (db && paths.length) await removeUnreferenced(db, paths);
  revalidatePath("/", "layout");
  return goSomewhere(family.id);
}

export async function makeAdminAction(formData: FormData) {
  const { family } = await requireFamily();
  const supabase = await createClient();
  await supabase.rpc("transfer_admin", { p_family: family.id, p_member: String(formData.get("memberId")) });
  revalidatePath("/family");
  redirect("/family/leave");
}

export async function deleteFamilyAction(_prev: LeaveState, formData: FormData): Promise<LeaveState> {
  const t = await getT();
  if (formData.get("understand") !== "on") return { error: t.leave.understand };
  const { family } = await requireFamily();
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_family", { p_family: family.id });
  if (error) return { error: friendlyError(error.message, t) };
  const db = adminClient();
  if (db) await removeFamilyFiles(db, family.id);
  revalidatePath("/", "layout");
  return goSomewhere(family.id);
}
