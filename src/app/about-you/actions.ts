"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/family";
import { safeNext } from "@/lib/format";
import { AGE_RANGES, FAMILY_ROLES, GENDERS, REFERRAL_SOURCES, isValid } from "@/lib/demographics";
import { getT } from "@/lib/i18n/server";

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
  const t = await getT();

  const age = String(formData.get("age_range") ?? "");
  const role = String(formData.get("family_role") ?? "");
  const gender = String(formData.get("gender") ?? "");
  const source = String(formData.get("referral_source") ?? "");
  if (!isValid(AGE_RANGES, age)) return { error: t.aboutYou.errAge };
  if (!isValid(FAMILY_ROLES, role)) return { error: t.aboutYou.errRole };
  if (!isValid(GENDERS, gender)) return { error: t.aboutYou.errGender };
  if (!isValid(REFERRAL_SOURCES, source)) return { error: t.aboutYou.errHeard };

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
  if (error) return { error: t.aboutYou.errSave };

  redirect(safeNext(String(formData.get("next") ?? "")));
}
