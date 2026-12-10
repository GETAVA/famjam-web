import Link from "next/link";
import { JarLogo, Wordmark } from "./JarLogo";

export const LEGAL_UPDATED = "December 9, 2026";
export const CONTACT_EMAIL = "hello@joinfamjam.com";

export function LegalPage({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-5 py-10">
      <Link href="/" className="flex items-center gap-3 self-start" aria-label="FamJam home">
        <JarLogo size={40} />
        <Wordmark className="text-[26px]" />
      </Link>
      <header>
        <h1 className="font-display text-[34px] font-semibold leading-tight">{title}</h1>
        <p className="mt-1 text-[15px] text-muted">Last updated {LEGAL_UPDATED}</p>
        <div className="mt-4 rounded-[22px] bg-peach p-5 text-[17px] leading-relaxed">{intro}</div>
      </header>
      <article className="flex flex-col gap-7 text-[17px] leading-relaxed [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:mt-2 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_a]:font-bold [&_a]:text-ember [&_a]:underline">
        {children}
      </article>
      <footer className="flex flex-wrap gap-4 border-t border-line pt-5 text-[15px] font-bold text-muted">
        <Link href="/privacy" className="underline underline-offset-4">Privacy Policy</Link>
        <Link href="/terms" className="underline underline-offset-4">Terms of Use</Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>
      </footer>
    </main>
  );
}
