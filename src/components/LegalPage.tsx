import Link from "next/link";
import { JarLogo, Wordmark } from "./JarLogo";
import { LanguageToggle } from "./LanguageToggle";
import { getT } from "@/lib/i18n/server";

export const LEGAL_UPDATED = "December 10, 2026";
export const CONTACT_EMAIL = "hello@joinfamjam.com";

export async function LegalPage({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  const t = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-5 py-10">
      <div className="flex items-center gap-3">
        <Link href="/" className="flex items-center gap-3" aria-label="FamJam">
          <JarLogo size={40} />
          <Wordmark className="text-[26px]" />
        </Link>
        <LanguageToggle className="ml-auto" />
      </div>
      <header>
        <h1 className="font-display text-[34px] font-semibold leading-tight">{title}</h1>
        <p className="mt-1 text-[15px] text-muted">{t.legal.lastUpdated(t.lang === "es" ? t.legal.updatedDate : LEGAL_UPDATED)}</p>
        {t.legal.englishGoverns && <p className="mt-1 text-[14px] text-muted">{t.legal.englishGoverns}</p>}
        <div className="mt-4 rounded-[22px] bg-peach p-5 text-[17px] leading-relaxed">{intro}</div>
      </header>
      <article className="flex flex-col gap-7 text-[17px] leading-relaxed [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:mt-2 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_a]:font-bold [&_a]:text-ember [&_a]:underline">
        {children}
      </article>
      <footer className="flex flex-wrap gap-4 border-t border-line pt-5 text-[15px] font-bold text-muted">
        <Link href="/privacy" className="underline underline-offset-4">{t.common.privacyPolicy}</Link>
        <Link href="/terms" className="underline underline-offset-4">{t.common.termsOfUse}</Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>
      </footer>
    </main>
  );
}
