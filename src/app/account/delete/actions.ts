"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { ACTIVE_FAMILY_COOKIE, getUser } from "@/lib/family";
import { removeFamilyFiles, removeUnreferenced, sharedPaths } from "@/lib/cleanup";
import { getT } from "@/lib/i18n/server";

export type DeleteState = { error?: string };

type Row = { id: string; family_id: string; role: string; created_at: string };

/** What happens to each family when this person deletes their account. */
export async function accountPlan(userId: string) {
  const db = adminClient();
  if (!db) return null;
  const { data: mine } = await db
    .from("family_members")
    .select("id, family_id, role, created_at, families(name)")
    .eq("user_id", userId);
  const plan: { familyId: string; familyName: string; memberId: string; outcome: "handover" | "delete" | "remove"; heir?: { id: string; name: string } }[] = [];
  for (const m of (mine ?? []) as unknown as (Row & { families: { name: string } })[]) {
    if (m.role !== "admin") {
      plan.push({ familyId: m.family_id, familyName: m.families.name, memberId: m.id, outcome: "remove" });
      continue;
    }
    const { data: heirs } = await db
      .from("family_members")
      .select("id, display_name")
      .eq("family_id", m.family_id)
      .in("role", ["member", "admin"])
      .neq("id", m.id)
      .order("created_at", { ascending: true })
      .limit(1);
    const heir = heirs?.[0];
    plan.push(
      heir
        ? { familyId: m.family_id, familyName: m.families.name, memberId: m.id, outcome: "handover", heir: { id: heir.id, name: heir.display_name } }
        : { familyId: m.family_id, familyName: m.families.name, memberId: m.id, outcome: "delete" },
    );
  }
  return plan;
}

export async function deleteAccountAction(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const t = await getT();
  const typed = String(formData.get("confirm") ?? "").trim().toUpperCase();
  if (typed !== t.account.word) return { error: t.account.wrongWord(t.account.word) };
  const user = await getUser();
  if (!user) redirect("/login");
  const db = adminClient();
  const plan = await accountPlan(user.id);
  if (!db || !plan) return { error: t.account.notReady };

  try {
    const paths: string[] = [];
    for (const p of plan) {
      if (p.outcome === "delete") {
        await removeFamilyFiles(db, p.familyId);
        await db.from("families").delete().eq("id", p.familyId);
        continue;
      }
      if (p.outcome === "handover" && p.heir) {
        await db.from("family_members").update({ role: "admin" }).eq("id", p.heir.id);
      }
      // Kid profiles this person looked after go to the family's admin.
      const { data: admin } = await db
        .from("family_members")
        .select("id")
        .eq("family_id", p.familyId)
        .eq("role", "admin")
        .neq("id", p.memberId)
        .limit(1)
        .maybeSingle();
      if (admin) await db.from("family_members").update({ managed_by: admin.id }).eq("managed_by", p.memberId);
      paths.push(...(await sharedPaths(db, p.memberId)));
      await db.from("family_stickers").delete().eq("created_by", p.memberId);
      await db.from("family_members").delete().eq("id", p.memberId);
    }
    await removeUnreferenced(db, [...new Set(paths)]);
    const { error } = await db.auth.admin.deleteUser(user.id);
    if (error) throw error;
  } catch (e) {
    console.error("account deletion failed", (e as Error).message);
    return { error: t.account.notReady };
  }

  // Sign this browser out (the account is already gone).
  await (await createClient()).auth.signOut().catch(() => undefined);
  const store = await cookies();
  store.delete(ACTIVE_FAMILY_COOKIE);
  for (const c of store.getAll()) if (c.name.startsWith("sb-")) store.delete(c.name);
  redirect("/?deleted=1");
}
