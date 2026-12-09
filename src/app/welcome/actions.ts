"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setActiveFamilyCookie } from "@/lib/family";
import { friendlyError } from "@/lib/format";

export type FormState = { error?: string };

export async function createFamily(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("familyName") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const relationship = String(formData.get("relationship") ?? "").trim();
  if (!name) return { error: "Please give your family a name." };
  if (!displayName) return { error: "Please tell us your name." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_family", {
    p_name: name.slice(0, 80),
    p_display_name: displayName.slice(0, 60),
    p_relationship: relationship.slice(0, 40),
  });
  if (error || !data) return { error: friendlyError(error?.message) };

  await setActiveFamilyCookie(data as string);
  redirect("/family?new=1");
}
