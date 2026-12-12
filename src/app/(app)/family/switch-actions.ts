"use server";

import { redirect } from "next/navigation";
import { getMemberships, setActiveFamilyCookie } from "@/lib/family";

/**
 * Switch which family or friend group you're looking at. This is a button (a POST),
 * not a link: links get fetched ahead of time in the background, and a background
 * fetch must never change which family you're in.
 */
export async function switchFamily(formData: FormData) {
  const familyId = String(formData.get("familyId") ?? "");
  const memberships = await getMemberships();
  if (memberships.some((m) => m.family_id === familyId)) await setActiveFamilyCookie(familyId);
  redirect("/home");
}
