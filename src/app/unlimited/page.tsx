import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JarLogo } from "@/components/JarLogo";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary } from "@/components/ui";
import { getAllowance, getMemberships, getUser } from "@/lib/family";
import { safeNext } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { requestUnlimited } from "./actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.unlimited };
}

export default async function UnlimitedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; requested?: string; next?: string; kind?: string }>;
}) {
  const { reason, requested, next, kind: kindParam } = await searchParams;
  const groups = kindParam === "friends";
  if (!(await getUser())) redirect("/login");
  const [allowance, memberships] = await Promise.all([getAllowance(), getMemberships()]);
  const target = safeNext(next, "");
  const t = await getT();

  // Already Unlimited (or not at the limit): carry on to where they were going.
  if (!allowance.atLimitFor(groups ? "friends" : "family") && !requested)
    redirect(target || (reason === "start" ? `/welcome?another=1${groups ? "&kind=friends" : ""}` : "/family"));

  // Count how often people hit the 2-family limit (shows in the admin dashboard).
  if (!requested) {
    const supabase = await createClient();
    await supabase.rpc("track", {
      p_name: "locked_feature_tapped",
      p_props: { feature: groups ? "third_group" : "third_family", reason: reason === "join" ? "join" : "start" },
      p_family: null,
    });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <p className="font-display text-[22px] font-bold">
          <span className="text-lid">FamJam</span> <span className="text-ember">{t.unlimited.word}</span>
        </p>
      </div>

      {requested ? (
        <section className="flex flex-col gap-3 rounded-[22px] bg-peach p-5">
          <h1 className="font-display text-[26px] font-semibold leading-tight">{t.unlimited.thanks}</h1>
          <p>{t.unlimited.thanksBody}</p>
        </section>
      ) : (
        <>
          <section>
            <h1 className="font-display text-[30px] font-semibold leading-tight">
              {groups ? (reason === "join" ? t.unlimited.titleJoinGroup : t.unlimited.titleStartGroup) : reason === "join" ? t.unlimited.titleJoin : t.unlimited.titleStart}
            </h1>
            <p className="mt-2 text-[18px] text-muted">{groups ? t.unlimited.bodyGroups : t.unlimited.body}</p>
          </section>

          <section className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
            <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-muted">{t.unlimited.yourFamilies}</h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              {memberships.map((m) => (
                <li key={m.family_id} className="font-bold">
                  {m.families.name}
                </li>
              ))}
            </ul>
          </section>

          <form action={requestUnlimited} className="flex flex-col gap-3">
            <input type="hidden" name="reason" value={reason === "join" ? "join" : "start"} />
            <input type="hidden" name="next" value={target} />
            <SubmitButton className={btnPrimary} pendingText={t.unlimited.oneMoment}>
              {t.unlimited.want}
            </SubmitButton>
            <p className="text-center text-[15px] text-muted">{t.unlimited.soon}</p>
          </form>
        </>
      )}

      <Link href="/home" className="min-h-11 text-center font-bold text-ember underline underline-offset-4">
        {t.unlimited.back}
      </Link>
    </main>
  );
}
