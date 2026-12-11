"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setActiveFamilyCookie } from "@/lib/family";
import { friendlyError } from "@/lib/i18n";
import { getBaseT as getT } from "@/lib/i18n/server";

export type FormState = { error?: string };

export async function createFamily(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("familyName") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const relationship = String(formData.get("relationship") ?? "").trim();
  const friends = formData.get("kind") === "friends";
  const t = await getT();
  if (!name) return { error: friends ? t.welcome.errGroupName : t.welcome.errFamilyName };
  if (!displayName) return { error: t.welcome.errYourName };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_family", {
    p_name: name.slice(0, 80),
    p_display_name: displayName.slice(0, 60),
    p_relationship: friends ? "" : relationship.slice(0, 40),
    ...(friends ? { p_kind: "friends" } : {}),
  });
  if (error || !data) return { error: friendlyError(error?.message, t) };

  await setActiveFamilyCookie(data as string);
  redirect("/family?new=1");
}
