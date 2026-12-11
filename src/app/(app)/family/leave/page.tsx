import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { BackIcon } from "@/components/Icons";
import { SubmitButton } from "@/components/SubmitButton";
import { card } from "@/components/ui";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { getT } from "@/lib/i18n/server";
import { makeAdminAction } from "./actions";
import { DeleteFamilyForm, LeaveForm } from "./LeaveForms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.leave };
}

export default async function LeavePage() {
  const { family, me } = await requireFamily();
  const t = await getT();
  const members = await getFamilyMembers(family.id);
  const otherAdults = members.filter((m) => m.id !== me.id && (m.role === "member" || m.role === "admin"));
  const isAdmin = me.role === "admin";

  return (
    <main className="flex flex-col pb-6">
      <header className="flex items-center gap-2 px-3 pb-2 pt-4">
        <Link href="/family" aria-label={t.common.back} className="flex h-12 w-12 items-center justify-center rounded-full">
          <BackIcon />
        </Link>
        <h1 className="font-display text-[22px] font-semibold">{t.leave.title(family.name)}</h1>
      </header>

      <div className="flex flex-col gap-4 px-4">
        {!isAdmin && (
          <>
            <p className="text-[17px]">{t.leave.body}</p>
            <LeaveForm />
          </>
        )}

        {isAdmin && otherAdults.length > 0 && (
          <section className={`${card} flex flex-col gap-3`}>
            <h2 className="font-display text-[21px] font-semibold">{t.leave.adminTitle}</h2>
            <p className="text-muted">{t.leave.adminBody}</p>
            <ul className="flex flex-col gap-2">
              {otherAdults.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar name={m.display_name} color={m.avatar_color} url={m.avatar_url} icon={m.avatar_icon} />
                  <span className="min-w-0 flex-1 truncate text-[17px] font-extrabold">{m.display_name}</span>
                  <form action={makeAdminAction}>
                    <input type="hidden" name="memberId" value={m.id} />
                    <SubmitButton className="min-h-11 rounded-full bg-peach px-4 text-[15px] font-extrabold text-lid-soft" pendingText={t.leave.updating}>
                      {t.leave.makeAdminShort}
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        )}

        {isAdmin && otherAdults.length === 0 && (
          <>
            <section className="flex flex-col gap-2 rounded-[22px] bg-peach p-4">
              <h2 className="font-display text-[21px] font-semibold">{t.leave.lastAdultTitle}</h2>
              <p>{t.leave.lastAdultBody}</p>
            </section>
            <DeleteFamilyForm familyName={family.name} />
          </>
        )}
      </div>
    </main>
  );
}
