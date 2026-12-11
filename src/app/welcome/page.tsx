import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JarLogo } from "@/components/JarLogo";
import { getAllowance, getMemberships, getUser } from "@/lib/family";
import { requireProfile } from "@/lib/profile";
import { CreateFamilyForm } from "./CreateFamilyForm";
import { signOut } from "../login/actions";
import { getBaseT } from "@/lib/i18n/server";
import { LanguageToggle } from "@/components/LanguageToggle";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getBaseT()).titles.welcome };
}

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ another?: string; kind?: string }> }) {
  const { another, kind: kindParam } = await searchParams;
  const kind = kindParam === "friends" ? "friends" : "family";
  const user = await getUser();
  if (!user) redirect("/login");
  await requireProfile("/welcome");
  const memberships = await getMemberships();
  const startingAnother = memberships.length > 0;
  if (startingAnother && another !== "1") redirect("/home");
  if (startingAnother && (await getAllowance()).atLimitFor(kind)) redirect(`/unlimited?reason=start&kind=${kind}`);
  const t = await getBaseT();
  const friends = kind === "friends";
  const tab = (k: "family" | "friends") => `/welcome?kind=${k}${startingAnother ? "&another=1" : ""}`;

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

      <nav aria-label={t.welcome.whatStarting} className="-mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-peach p-1.5">
        {(["family", "friends"] as const).map((k) => (
          <Link
            key={k}
            href={tab(k)}
            aria-current={kind === k ? "page" : undefined}
            className={`flex min-h-12 items-center justify-center rounded-xl text-center text-[16px] font-extrabold ${
              kind === k ? "bg-white text-lid shadow-[0_1px_4px_rgba(67,20,7,0.1)]" : "text-lid-soft"
            }`}
          >
            {k === "family" ? `👨‍👩‍👧 ${t.welcome.kindFamily}` : `👯 ${t.welcome.kindFriends}`}
          </Link>
        ))}
      </nav>

      <section className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
        <h2 className="font-display text-[22px] font-semibold">
          {friends ? (startingAnother ? t.welcome.newGroup : t.welcome.titleGroup) : startingAnother ? t.welcome.newFamily : t.welcome.startFamily}
        </h2>
        <p className="mb-4 mt-1 text-muted">
          {friends ? t.welcome.groupEach : startingAnother ? t.welcome.eachFamily : t.welcome.inviteAfter}
        </p>
        <CreateFamilyForm suggestedName="" kind={kind} />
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
