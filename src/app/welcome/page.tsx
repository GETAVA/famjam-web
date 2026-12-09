import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JarLogo } from "@/components/JarLogo";
import { getMemberships, getUser } from "@/lib/family";
import { requireProfile } from "@/lib/profile";
import { CreateFamilyForm } from "./CreateFamilyForm";
import { signOut } from "../login/actions";

export const metadata: Metadata = { title: "Welcome" };

export default async function WelcomePage() {
  const user = await getUser();
  if (!user) redirect("/login");
  await requireProfile("/welcome");
  const memberships = await getMemberships();
  if (memberships.length > 0) redirect("/home");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-tight">Welcome to FamJam!</h1>
          <p className="text-[15px] text-muted">Signed in as {user.email}</p>
        </div>
      </div>

      <section className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
        <h2 className="font-display text-[22px] font-semibold">Start your family</h2>
        <p className="mb-4 mt-1 text-muted">You can invite everyone by text right after this.</p>
        <CreateFamilyForm suggestedName="" />
      </section>

      <section className="rounded-[22px] bg-peach p-5">
        <h2 className="font-display text-[20px] font-semibold">Were you invited?</h2>
        <p className="mt-1">
          Open the invite link someone texted you. It will add you to their family — no need to start a new one.
        </p>
      </section>

      <form action={signOut}>
        <button type="submit" className="min-h-11 font-bold text-muted underline underline-offset-4">
          Sign out
        </button>
      </form>
    </main>
  );
}
