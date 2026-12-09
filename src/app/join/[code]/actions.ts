"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setActiveFamilyCookie } from "@/lib/family";
import { friendlyError } from "@/lib/format";

export type JoinState = { error?: string };

export async function joinFamily(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const code = String(formData.get("code") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim();
  const relationship = String(formData.get("relationship") ?? "").trim();
  if (!displayName) return { error: "Please tell your family your name." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_family", {
    p_code: code,
    p_display_name: displayName.slice(0, 60),
    p_relationship: relationship.slice(0, 40),
  });
  if (error || !data) return { error: friendlyError(error?.message) };

  await setActiveFamilyCookie(data as string);
  redirect("/home?joined=1");
}
