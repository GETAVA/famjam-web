"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/format";

/** Records "I want Unlimited" (payments come later). */
export async function requestUnlimited(formData: FormData) {
  const reason = String(formData.get("reason") ?? "") === "join" ? "join" : "start";
  const supabase = await createClient();
  await supabase.rpc("track", { p_name: "unlimited_requested", p_props: { reason }, p_family: null });
  const next = safeNext(String(formData.get("next") ?? ""), "");
  redirect(`/unlimited?requested=1&reason=${reason}${next ? `&next=${encodeURIComponent(next)}` : ""}`);
}
