import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JarLogo, Wordmark } from "@/components/JarLogo";
import { btnPrimary } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { getAllowance, getMemberships, getUser } from "@/lib/family";
import { requireProfile } from "@/lib/profile";
import { JoinForm } from "./JoinForm";
import { getBaseT } from "@/lib/i18n/server";
import { withKind } from "@/lib/i18n";
import { LanguageToggle } from "@/components/LanguageToggle";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getBaseT()).titles.invited };
}

type Invite = {
  family_id: string;
  family_name: string;
  member_count: number;
  member_limit: number;
  already_member: boolean;
  kind?: "family" | "friends";
};

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invite", { p_code: code });
  const invite = (Array.isArray(data) ? data[0] : data) as Invite | undefined;
  const user = await getUser();
  const kind = invite?.kind === "friends" ? "friends" : "family";
  const t = withKind(await getBaseT(), kind);

  if (invite?.already_member) redirect(`/switch/${invite.family_id}`);
  if (user && invite) await requireProfile(`/join/${code}`);
  if (user && invite && (await getAllowance()).atLimitFor(kind)) {
    redirect(`/unlimited?reason=join&kind=${kind}&next=${encodeURIComponent(`/join/${code}`)}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <Wordmark className="text-[30px]" />
        <LanguageToggle className="ml-auto" />
      </div>

      {!invite ? (
        <section className="rounded-[22px] bg-peach p-5">
          <h1 className="font-display text-[26px] font-semibold">{t.join.notWorking}</h1>
          <p className="mt-2">{t.join.notWorkingBody}</p>
        </section>
      ) : invite.member_count >= invite.member_limit ? (
        <section className="rounded-[22px] bg-peach p-5">
          <h1 className="font-display text-[26px] font-semibold">{t.join.full(invite.family_name)}</h1>
          <p className="mt-2">{t.join.fullBody(invite.member_limit)}</p>
        </section>
      ) : (
        <>
          <section>
            <p className="text-[15px] font-extrabold uppercase tracking-wider text-ember">{t.join.invited}</p>
            <h1 className="mt-1 font-display text-[34px] font-semibold leading-tight">{t.join.joinName(invite.family_name)}</h1>
            <p className="mt-2 text-[18px] text-muted">{t.join.intro}</p>
          </section>

          {user ? (
            <section className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
              <JoinForm
                code={code}
                familyName={invite.family_name}
                suggestedName={(await getMemberships())[0]?.display_name ?? ""}
                kind={kind}
              />
            </section>
          ) : (
            <div className="flex flex-col gap-3">
              <Link href={`/login?next=${encodeURIComponent(`/join/${code}`)}`} className={btnPrimary}>
                {t.join.withEmail}
              </Link>
              <p className="text-center text-[15px] text-muted">{t.join.noPassword}</p>
            </div>
          )}
        </>
      )}
    </main>
  );
}
