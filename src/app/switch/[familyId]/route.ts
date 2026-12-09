import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getMemberships, setActiveFamilyCookie } from "@/lib/family";

/** Switch which family you're looking at, then go to its feed. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const memberships = await getMemberships();
  if (memberships.some((m) => m.family_id === familyId)) {
    await setActiveFamilyCookie(familyId);
  }
  redirect("/home");
}
