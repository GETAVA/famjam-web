import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { MEDIA_BUCKET } from "./supabase/env";
import type { Family, Member, Membership } from "./types";

export const ACTIVE_FAMILY_COOKIE = "fj_family";

/** The signed-in person (verified), or null. */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub as string, email: (claims.email as string | undefined) ?? "" };
});

/** Every family the signed-in person belongs to. */
export const getMemberships = cache(async (): Promise<Membership[]> => {
  const user = await getUser();
  if (!user) return [];
  const supabase = await createClient();
  // "!family_members_family_id_fkey" names the exact link to use. Without it the
  // database also sees indirect links (e.g. through challenge_votes) and refuses
  // the request as ambiguous.
  let { data, error } = await supabase
    .from("family_members")
    .select("*, families!family_members_family_id_fkey(id, name, invite_code, plan, member_limit, kind)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (error && /kind/.test(error.message)) {
    // The friend-groups database update hasn't been run yet: everything is a family.
    ({ data, error } = await supabase
      .from("family_members")
      .select("*, families!family_members_family_id_fkey(id, name, invite_code, plan, member_limit)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }));
    data = (data ?? []).map((m) => ({ ...m, families: { ...m.families, kind: "family" } }));
  }
  // Never treat a failed lookup as "no families": that sends people to create a
  // new family instead of showing them their own. Show the error page instead.
  if (error) throw new Error(`Couldn't load families: ${error.message}`);
  return (data ?? []) as Membership[];
});

export type ActiveFamily = { family: Family; me: Member; memberships: Membership[] };

/** The family the person is looking at right now (they can switch on the Family tab). */
export const getActiveFamily = cache(async (): Promise<ActiveFamily | null> => {
  const memberships = await getMemberships();
  if (memberships.length === 0) return null;
  const chosen = (await cookies()).get(ACTIVE_FAMILY_COOKIE)?.value;
  const m = memberships.find((x) => x.family_id === chosen) ?? memberships[0]!;
  const { families, ...me } = m;
  return { family: families, me, memberships };
});

/** For signed-in pages: sends people to sign in, or to set up a family first. */
export async function requireFamily(): Promise<ActiveFamily> {
  const user = await getUser();
  if (!user) redirect("/login");
  const active = await getActiveFamily();
  if (!active) redirect("/welcome");
  return active;
}

/** Everyone in a family, adults first, then kid profiles. */
export const getFamilyMembers = cache(async (familyId: string): Promise<Member[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("family_members")
    .select("*")
    .eq("family_id", familyId)
    .order("created_at", { ascending: true });
  const members = (data ?? []) as Member[];
  // Profile photos are private: make short-lived links for this page view.
  const paths = members.map((m) => m.avatar_path).filter((p): p is string => Boolean(p));
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60 * 6);
    const urls = new Map((signed ?? []).filter((s) => s.path && s.signedUrl).map((s) => [s.path!, s.signedUrl]));
    members.forEach((m) => (m.avatar_url = m.avatar_path ? (urls.get(m.avatar_path) ?? null) : null));
  }
  return [...members.filter((m) => m.role !== "kid"), ...members.filter((m) => m.role === "kid")];
});

export async function setActiveFamilyCookie(familyId: string) {
  (await cookies()).set(ACTIVE_FAMILY_COOKIE, familyId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** The address of this site for links (invite links, sign-in emails). */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export type Allowance = { families: number; groups: number; limit: number | null; plan: "free" | "unlimited" };

/** How many families the person is in, and whether they can add another. */
export const getAllowance = cache(async (): Promise<Allowance & { atLimit: boolean; groupsAtLimit: boolean; atLimitFor: (k: "family" | "friends") => boolean }> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_family_allowance");
  const a = (data ?? { families: 0, limit: 2, plan: "free" }) as Allowance;
  const groups = a.groups ?? 0;
  const full = (n: number) => a.limit !== null && n >= a.limit;
  return {
    ...a,
    groups,
    atLimit: full(a.families),
    groupsAtLimit: full(groups),
    atLimitFor: (k) => full(k === "friends" ? groups : a.families),
  };
});
