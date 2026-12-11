import Link from "next/link";
import { redirect } from "next/navigation";
import { JarLogo, Wordmark } from "@/components/JarLogo";
import { btnPrimary } from "@/components/ui";
import { getUser } from "@/lib/family";
import { getT } from "@/lib/i18n/server";
import { LanguageToggle } from "@/components/LanguageToggle";

export default async function Landing({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  if (await getUser()) redirect("/home");
  const t = await getT();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <Wordmark className="text-[30px]" />
        <LanguageToggle className="ml-auto" />
      </div>

      {deleted && (
        <p role="status" className="mt-6 rounded-2xl bg-peach p-4 font-bold">
          {t.landing.accountDeleted}
        </p>
      )}

      <section className="mt-12 flex flex-col gap-4">
        <h1 className="font-display text-[38px] font-semibold leading-[1.1]">
          {t.landing.headline}
        </h1>
        <p className="text-[18px] text-muted">{t.landing.intro}</p>
      </section>

      <ul className="mt-8 flex flex-col gap-3 text-[17px]">
        {t.landing.bullets.map((b) => (
          <li key={b} className="flex items-start gap-3">
            <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-jam" />
            {b}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Link href="/login" className={btnPrimary}>
          {t.landing.start}
        </Link>
        <Link href="/login" className="min-h-11 text-center font-bold text-ember underline underline-offset-4">
          {t.landing.haveAccount}
        </Link>
        <p className="text-center text-[15px] text-muted">
          {t.landing.invited}
        </p>
        <p className="flex justify-center gap-4 pt-2 text-[14px] font-bold text-muted">
          <Link href="/privacy" className="underline underline-offset-4">{t.common.privacy}</Link>
          <Link href="/terms" className="underline underline-offset-4">{t.common.terms}</Link>
        </p>
      </div>
    </main>
  );
}
