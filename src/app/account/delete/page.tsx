import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackIcon } from "@/components/Icons";
import { getUser } from "@/lib/family";
import { getT } from "@/lib/i18n/server";
import { accountPlan } from "./actions";
import { DeleteForm } from "./DeleteForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.deleteAccount };
}

export default async function DeleteAccountPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/account/delete");
  const t = await getT();
  const plan = await accountPlan(user.id);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5 py-6">
      <header className="flex items-center gap-2">
        <Link href="/family" aria-label={t.common.back} className="-ml-3 flex h-12 w-12 items-center justify-center rounded-full">
          <BackIcon />
        </Link>
        <h1 className="font-display text-[26px] font-semibold">{t.account.title}</h1>
      </header>
      <p className="text-[17px]">{t.account.body}</p>
      {!plan ? (
        <p className="rounded-2xl bg-peach p-4 font-bold">{t.account.notReady}</p>
      ) : (
        <>
          {plan.length > 0 && (
            <section className="rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
              <h2 className="mb-2 text-[13px] font-extrabold uppercase tracking-wider text-muted">{t.account.families}</h2>
              <ul className="flex flex-col gap-1.5">
                {plan.map((p) => (
                  <li key={p.familyId}>
                    {p.outcome === "handover"
                      ? t.account.handover(p.familyName, p.heir!.name)
                      : p.outcome === "delete"
                        ? t.account.deleted(p.familyName)
                        : t.account.removed(p.familyName)}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <DeleteForm />
        </>
      )}
    </main>
  );
}
