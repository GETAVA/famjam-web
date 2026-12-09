import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JarLogo, Wordmark } from "@/components/JarLogo";
import { getUser } from "@/lib/family";
import { safeNext } from "@/lib/format";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = safeNext(next);
  if (await getUser()) redirect(target);

  const invited = target.startsWith("/join/");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={48} />
        <Wordmark className="text-[34px]" />
      </div>
      <div>
        <h1 className="font-display text-[28px] font-semibold leading-tight">
          {invited ? "Sign in to join your family" : "Sign in to FamJam"}
        </h1>
        <p className="mt-2 text-muted">
          {invited
            ? "Enter your email and we'll send you a link. Then you'll join your family."
            : "New here? Same steps — entering your email creates your account."}
        </p>
      </div>
      <LoginForm next={target} linkError={error === "link"} />
    </main>
  );
}
