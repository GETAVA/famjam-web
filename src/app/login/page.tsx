import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JarLogo, Wordmark } from "@/components/JarLogo";
import { getUser } from "@/lib/family";
import { safeNext } from "@/lib/format";
import { LoginForm } from "./LoginForm";
import { getT } from "@/lib/i18n/server";
import { LanguageToggle } from "@/components/LanguageToggle";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.signIn };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = safeNext(next);
  if (await getUser()) redirect(target);

  const invited = target.startsWith("/join/");
  const t = await getT();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={48} />
        <Wordmark className="text-[34px]" />
        <LanguageToggle className="ml-auto" />
      </div>
      <div>
        <h1 className="font-display text-[28px] font-semibold leading-tight">
          {invited ? t.login.titleInvited : t.login.title}
        </h1>
        <p className="mt-2 text-muted">
          {invited ? t.login.subInvited : t.login.sub}
        </p>
      </div>
      <LoginForm next={target} linkError={error === "link"} />
    </main>
  );
}
