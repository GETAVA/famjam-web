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

export const metadata: Metadata = { title: "FamJam Unlimited" };

export default async function UnlimitedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; requested?: string; next?: string }>;
}) {
  const { reason, requested, next } = await searchParams;
  if (!(await getUser())) redirect("/login");
  const [allowance, memberships] = await Promise.all([getAllowance(), getMemberships()]);
  const target = safeNext(next, "");

  // Already Unlimited (or not at the limit): carry on to where they were going.
  if (!allowance.atLimit && !requested) redirect(target || (reason === "start" ? "/welcome?another=1" : "/family"));

  // Count how often people hit the 2-family limit (shows in the admin dashboard).
  if (!requested) {
    const supabase = await createClient();
    await supabase.rpc("track", {
      p_name: "locked_feature_tapped",
      p_props: { feature: "third_family", reason: reason === "join" ? "join" : "start" },
      p_family: null,
    });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <p className="font-display text-[22px] font-bold">
          <span className="text-lid">FamJam</span> <span className="text-ember">Unlimited</span>
        </p>
      </div>

      {requested ? (
        <section className="flex flex-col gap-3 rounded-[22px] bg-peach p-5">
          <h1 className="font-display text-[26px] font-semibold leading-tight">Thanks — you&rsquo;re on the list!</h1>
          <p>
            Unlimited is coming soon. We&rsquo;ll let you know as soon as it&rsquo;s ready, and you&rsquo;ll be one of the first
            to get it.
          </p>
        </section>
      ) : (
        <>
          <section>
            <h1 className="font-display text-[30px] font-semibold leading-tight">
              {reason === "join" ? "Join more than 2 families" : "Start more than 2 families"}
            </h1>
            <p className="mt-2 text-[18px] text-muted">
              Free accounts can be part of 2 families. Become an Unlimited member to start or join as many as you like —
              every side of the family, all in one app.
            </p>
          </section>

          <section className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
            <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-muted">Your families now</h2>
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
            <SubmitButton className={btnPrimary} pendingText="One moment…">
              I want Unlimited
            </SubmitButton>
            <p className="text-center text-[15px] text-muted">Coming soon — tap to get on the early list.</p>
          </form>
        </>
      )}

      <Link href="/home" className="min-h-11 text-center font-bold text-ember underline underline-offset-4">
        Back to FamJam
      </Link>
    </main>
  );
}
