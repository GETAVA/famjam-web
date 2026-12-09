import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { getUser } from "./family";

export type UserProfile = {
  user_id: string;
  age_range: string;
  family_role: string;
  gender: string;
  referral_source: string;
};

export const getProfile = cache(async (): Promise<UserProfile | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_profiles")
    .select("user_id, age_range, family_role, gender, referral_source")
    .eq("user_id", user.id)
    .maybeSingle();
  return (data as UserProfile | null) ?? null;
});

/** Everyone answers the four "About you" questions once before using the app. */
export async function requireProfile(next: string) {
  if (!(await getProfile())) redirect(`/about-you?next=${encodeURIComponent(next)}`);
}
