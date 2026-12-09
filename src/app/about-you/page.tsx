import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JarLogo } from "@/components/JarLogo";
import { getUser } from "@/lib/family";
import { safeNext } from "@/lib/format";
import { getProfile } from "@/lib/profile";
import { AboutYouForm } from "./AboutYouForm";

export const metadata: Metadata = { title: "About you" };

export default async function AboutYouPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = safeNext(next);
  if (!(await getUser())) redirect(`/login?next=${encodeURIComponent(`/about-you?next=${target}`)}`);
  if (await getProfile()) redirect(target);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-tight">A little about you</h1>
          <p className="text-[15px] text-muted">Four quick taps — this only takes a moment.</p>
        </div>
      </div>
      <p className="rounded-2xl bg-peach px-4 py-3 text-[15px]">
        Your answers help us make FamJam better. They&rsquo;re never shown to your family or anyone else.
      </p>
      <AboutYouForm next={target} />
    </main>
  );
}
