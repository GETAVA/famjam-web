import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JarLogo, Wordmark } from "@/components/JarLogo";
import { btnPrimary } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { getAllowance, getMemberships, getUser } from "@/lib/family";
import { requireProfile } from "@/lib/profile";
import { JoinForm } from "./JoinForm";

export const metadata: Metadata = { title: "You're invited" };

type Invite = {
  family_id: string;
  family_name: string;
  member_count: number;
  member_limit: number;
  already_member: boolean;
};

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invite", { p_code: code });
  const invite = (Array.isArray(data) ? data[0] : data) as Invite | undefined;
  const user = await getUser();

  if (invite?.already_member) redirect(`/switch/${invite.family_id}`);
  if (user && invite) await requireProfile(`/join/${code}`);
  if (user && invite && (await getAllowance()).atLimit) {
    redirect(`/unlimited?reason=join&next=${encodeURIComponent(`/join/${code}`)}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <JarLogo size={44} />
        <Wordmark className="text-[30px]" />
      </div>

      {!invite ? (
        <section className="rounded-[22px] bg-peach p-5">
          <h1 className="font-display text-[26px] font-semibold">This invite link isn&rsquo;t working</h1>
          <p className="mt-2">
            It may have been replaced with a new one. Ask the family member who sent it to text you a fresh link.
          </p>
        </section>
      ) : invite.member_count >= invite.member_limit ? (
        <section className="rounded-[22px] bg-peach p-5">
          <h1 className="font-display text-[26px] font-semibold">{invite.family_name} is full</h1>
          <p className="mt-2">
            Their free plan has room for {invite.member_limit} people. Ask the family admin to make room for you.
          </p>
        </section>
      ) : (
        <>
          <section>
            <p className="text-[15px] font-extrabold uppercase tracking-wider text-ember">You&rsquo;re invited</p>
            <h1 className="mt-1 font-display text-[34px] font-semibold leading-tight">Join {invite.family_name}</h1>
            <p className="mt-2 text-[18px] text-muted">
              A private space for your family&rsquo;s photos, videos and chat. Only family members can see it.
            </p>
          </section>

          {user ? (
            <section className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
              <JoinForm
                code={code}
                familyName={invite.family_name}
                suggestedName={(await getMemberships())[0]?.display_name ?? ""}
              />
            </section>
          ) : (
            <div className="flex flex-col gap-3">
              <Link href={`/login?next=${encodeURIComponent(`/join/${code}`)}`} className={btnPrimary}>
                Join with my email
              </Link>
              <p className="text-center text-[15px] text-muted">
                No password needed. We&rsquo;ll email you a link to tap.
              </p>
            </div>
          )}
        </>
      )}
    </main>
  );
}
