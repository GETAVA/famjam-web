"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/family";
import { safeNext } from "@/lib/format";
import { AGE_RANGES, FAMILY_ROLES, GENDERS, REFERRAL_SOURCES, isValid } from "@/lib/demographics";

export type AboutState = { error?: string };

function header(h: Headers, name: string, max: number): string | null {
  const v = h.get(name);
  if (!v) return null;
  try {
    return decodeURIComponent(v).slice(0, max);
  } catch {
    return v.slice(0, max);
  }
}

export async function saveAboutYou(_prev: AboutState, formData: FormData): Promise<AboutState> {
  const user = await getUser();
  if (!user) redirect("/login");

  const age = String(formData.get("age_range") ?? "");
  const role = String(formData.get("family_role") ?? "");
  const gender = String(formData.get("gender") ?? "");
  const source = String(formData.get("referral_source") ?? "");
  if (!isValid(AGE_RANGES, age)) return { error: "Please choose your age range." };
  if (!isValid(FAMILY_ROLES, role)) return { error: "Please choose your place in the family." };
  if (!isValid(GENDERS, gender)) return { error: "Please choose an answer for gender (“Prefer not to say” is fine)." };
  if (!isValid(REFERRAL_SOURCES, source)) return { error: "Please tell us how you heard about FamJam." };

  // Approximate location from the network (Vercel adds these headers). No GPS, no address.
  const h = await headers();
  const timezone = String(formData.get("timezone") ?? "").slice(0, 64) || null;

  const supabase = await createClient();
  const { error } = await supabase.from("user_profiles").upsert({
    user_id: user.id,
    age_range: age,
    family_role: role,
    gender,
    referral_source: source,
    country: header(h, "x-vercel-ip-country", 2),
    region: header(h, "x-vercel-ip-country-region", 60),
    city: header(h, "x-vercel-ip-city", 80),
    timezone,
  });
  if (error) return { error: "Something went wrong saving your answers. Please try again." };

  redirect(safeNext(String(formData.get("next") ?? "")));
}
