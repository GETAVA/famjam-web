import Link from "next/link";
import { redirect } from "next/navigation";
import { JarLogo, Wordmark } from "@/components/JarLogo";
import { btnPrimary } from "@/components/ui";
import { getUser } from "@/lib/family";

export default async function Landing() {
  if (await getUser()) redirect("/home");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <Wordmark className="text-[30px]" />
      </div>

      <section className="mt-12 flex flex-col gap-4">
        <h1 className="font-display text-[38px] font-semibold leading-[1.1]">
          Preserving the family moments that matter.
        </h1>
        <p className="text-[18px] text-muted">
          One private place for your family&rsquo;s photos, videos and chat — instead of a messy group text. Only
          the people you invite can see anything.
        </p>
      </section>

      <ul className="mt-8 flex flex-col gap-3 text-[17px]">
        {[
          "Share photos and videos with just your family",
          "One family chat for parents, grandparents, aunts and cousins",
          "No ads. No strangers. Never public.",
        ].map((t) => (
          <li key={t} className="flex items-start gap-3">
            <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-jam" />
            {t}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Link href="/login" className={btnPrimary}>
          Start your family&rsquo;s FamJam
        </Link>
        <Link href="/login" className="min-h-11 text-center font-bold text-ember underline underline-offset-4">
          I already have an account
        </Link>
        <p className="text-center text-[15px] text-muted">
          Got invited? Just tap the link in your text message.
        </p>
        <p className="flex justify-center gap-4 pt-2 text-[14px] font-bold text-muted">
          <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
          <Link href="/terms" className="underline underline-offset-4">Terms</Link>
        </p>
      </div>
    </main>
  );
}
