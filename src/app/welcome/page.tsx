import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JarLogo } from "@/components/JarLogo";
import { getAllowance, getMemberships, getUser } from "@/lib/family";
import { requireProfile } from "@/lib/profile";
import { CreateFamilyForm } from "./CreateFamilyForm";
import { signOut } from "../login/actions";
import { getT } from "@/lib/i18n/server";
import { LanguageToggle } from "@/components/LanguageToggle";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.welcome };
}

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ another?: string }> }) {
  const { another } = await searchParams;
  const user = await getUser();
  if (!user) redirect("/login");
  await requireProfile("/welcome");
  const memberships = await getMemberships();
  const startingAnother = memberships.length > 0;
  if (startingAnother && another !== "1") redirect("/home");
  if (startingAnother && (await getAllowance()).atLimit) redirect("/unlimited?reason=start");
  const t = await getT();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-tight">
            {startingAnother ? t.welcome.titleAnother : t.welcome.title}
          </h1>
          <p className="text-[15px] text-muted">{t.welcome.signedInAs(user.email)}</p>
        </div>
      </div>
      <LanguageToggle className="-mt-4 self-start" />

      <section className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
        <h2 className="font-display text-[22px] font-semibold">{startingAnother ? t.welcome.newFamily : t.welcome.startFamily}</h2>
        <p className="mb-4 mt-1 text-muted">
          {startingAnother ? t.welcome.eachFamily : t.welcome.inviteAfter}
        </p>
        <CreateFamilyForm suggestedName="" />
      </section>

      {startingAnother ? (
        <Link href="/family" className="min-h-11 font-bold text-ember underline underline-offset-4">
          {t.welcome.backTo(memberships[0]!.families.name)}
        </Link>
      ) : (
      <section className="rounded-[22px] bg-peach p-5">
        <h2 className="font-display text-[20px] font-semibold">{t.welcome.wereInvited}</h2>
        <p className="mt-1">{t.welcome.openInvite}</p>
      </section>
      )}

      <form action={signOut}>
        <button type="submit" className="min-h-11 font-bold text-muted underline underline-offset-4">
          {t.common.signOut}
        </button>
      </form>
    </main>
  );
}
