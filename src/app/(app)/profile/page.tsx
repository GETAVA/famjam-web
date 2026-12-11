import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { redirect } from "next/navigation";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { ProfileEditor } from "./ProfileEditor";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.profile };
}

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ member?: string }> }) {
  const { member } = await searchParams;
  const { family, me, memberships } = await requireFamily();
  const members = await getFamilyMembers(family.id);
  const target = members.find((m) => m.id === (member ?? me.id));
  const isSelf = target?.id === me.id;
  const isMyKid = target?.role === "kid" && target.managed_by === me.id;
  if (!target || (!isSelf && !isMyKid)) redirect("/family");

  return (
    <ProfileEditor
      member={{
        id: target.id,
        familyId: family.id,
        name: target.display_name,
        relationship: target.relationship ?? "",
        color: target.avatar_color,
        icon: target.avatar_icon,
        url: target.avatar_url ?? null,
        isSelf,
      }}
      familyName={family.name}
      myMemberships={isSelf ? memberships.map((m) => ({ memberId: m.id, familyId: m.family_id, familyName: m.families.name })) : []}
    />
  );
}
