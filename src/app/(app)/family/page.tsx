import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { SubmitButton } from "@/components/SubmitButton";
import { btnSoft, card } from "@/components/ui";
import { getAllowance, getFamilyMembers, getUser, requireFamily, siteUrl } from "@/lib/family";
import { CONTACT_EMAIL } from "@/components/LegalPage";
import { isAppAdmin } from "@/lib/admin";
import type { Member } from "@/lib/types";
import { signOut } from "../../login/actions";
import { leaveFamily, removeMember, resetInvite } from "../actions";
import { AddKidForm } from "./AddKidForm";
import { InviteCard } from "./InviteCard";

export const metadata: Metadata = { title: "Family" };

const PLAN_NAMES = { free: "Free", plus: "Plus", premium: "Premium" } as const;

export default async function FamilyPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: isNew } = await searchParams;
  const { family, me, memberships } = await requireFamily();
  const members = await getFamilyMembers(family.id);
  const adults = members.filter((m) => m.role !== "kid");
  const kids = members.filter((m) => m.role === "kid");
  const isAdmin = me.role === "admin";
  const inviteLink = `${siteUrl()}/join/${family.invite_code}`;
  const showAdmin = await isAppAdmin();
  const allowance = await getAllowance();
  const nameOf = (id: string | null) => members.find((m) => m.id === id)?.display_name;
  const user = await getUser();
  // Opens an email to support with the details we need to find the account.
  const helpHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("FamJam help")}&body=${encodeURIComponent(
    `Hi FamJam team,\n\n(Tell us what's going on here.)\n\n---\nAccount email: ${user?.email ?? ""}\nName: ${me.display_name}\nFamily: ${family.name}`,
  )}`;

  function Row({ m }: { m: Member }) {
    const canRemove =
      m.id !== me.id && (isAdmin || (m.role === "kid" && m.managed_by === me.id));
    const canEdit = m.id === me.id || (m.role === "kid" && m.managed_by === me.id);
    const sub =
      m.role === "kid"
        ? [m.relationship, nameOf(m.managed_by) && `managed by ${nameOf(m.managed_by)}`].filter(Boolean).join(" · ")
        : [m.relationship, m.role === "admin" && "family admin"].filter(Boolean).join(" · ");
    return (
      <li className="flex items-center gap-3 border-t border-[#F8E8DC] py-2.5 first:border-t-0">
        <Avatar name={m.display_name} color={m.avatar_color} url={m.avatar_url} icon={m.avatar_icon} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-extrabold">
            {m.display_name}
            {m.id === me.id && <span className="font-semibold text-muted"> (you)</span>}
          </p>
          {sub && <p className="truncate text-[14px] text-muted">{sub}</p>}
        </div>
        {canEdit && (
          <Link href={`/profile?member=${m.id}`} className="flex min-h-11 items-center px-2 text-[14px] font-extrabold text-ember">
            Edit
          </Link>
        )}
        {canRemove && (
          <form action={removeMember}>
            <input type="hidden" name="memberId" value={m.id} />
            <SubmitButton className="min-h-11 px-2 text-[14px] font-bold text-muted" pendingText="Removing…">
              Remove
            </SubmitButton>
          </form>
        )}
      </li>
    );
  }

  return (
    <main>
      <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-6">
        <div className="min-w-0">
          <h1 className="truncate font-display text-[26px] font-semibold leading-tight">{family.name}</h1>
          <p className="text-[14px] font-semibold text-muted">Only these people can see your posts</p>
        </div>
        <p className="shrink-0 rounded-xl bg-peach px-3 py-1.5 text-center text-[13px] font-extrabold leading-tight text-lid-soft">
          {PLAN_NAMES[family.plan]}
          <br />
          {members.length} of {family.member_limit}
        </p>
      </header>

      <div className="flex flex-col gap-4 px-4">
        {isNew && (
          <div role="status" className="rounded-[22px] bg-white p-4 font-bold shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
            Your family space is ready! Now invite everyone — start with the grandparents.
          </div>
        )}

        <InviteCard link={inviteLink} familyName={family.name} senderName={me.display_name} familyId={family.id} />

        <section className={card}>
          <h2 className="pb-1 text-[13px] font-extrabold uppercase tracking-wider text-muted">Family members</h2>
          <ul>{adults.map((m) => <Row key={m.id} m={m} />)}</ul>
        </section>

        <section className={card}>
          <h2 className="pb-1 text-[13px] font-extrabold uppercase tracking-wider text-muted">Kids</h2>
          {kids.length > 0 ? (
            <ul className="mb-3">{kids.map((m) => <Row key={m.id} m={m} />)}</ul>
          ) : (
            <p className="mb-3 text-muted">Add your kids so the family can see who&rsquo;s who.</p>
          )}
          <AddKidForm />
        </section>

        <section className={card}>
          <h2 className="pb-2 text-[13px] font-extrabold uppercase tracking-wider text-muted">Your families</h2>
          {memberships.length > 1 && (
            <ul className="flex flex-col gap-2">
              {memberships.map((m) => (
                <li key={m.family_id}>
                  <Link
                    href={`/switch/${m.family_id}`}
                    aria-current={m.family_id === family.id ? "true" : undefined}
                    className={`flex min-h-12 items-center justify-between rounded-2xl px-4 font-extrabold ${
                      m.family_id === family.id ? "bg-ember text-white" : "bg-cream text-lid"
                    }`}
                  >
                    {m.families.name}
                    {m.family_id === family.id && <span className="text-[14px] font-bold">Viewing</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={allowance.atLimit ? "/unlimited?reason=start" : "/welcome?another=1"}
            className={`${btnSoft} mt-3 w-full`}
          >
            + Start another family
          </Link>
          <p className="mt-2 text-[14px] text-muted">
            {allowance.plan === "unlimited"
              ? "You're an Unlimited member — start or join as many families as you like."
              : `Free accounts can be part of 2 families (you're in ${allowance.families}). For example, your side and your spouse’s side.`}
          </p>
        </section>

        <section className={`${card} flex flex-col items-start gap-2`}>
          <h2 className="font-display text-[21px] font-semibold">Need help?</h2>
          <p className="text-muted">Something not working, or have an idea? Email us and we&rsquo;ll get back to you.</p>
          <a href={helpHref} className={`${btnSoft} w-full`}>
            Email {CONTACT_EMAIL}
          </a>
        </section>

        <section className="flex flex-col items-start gap-1 px-1 pb-4">
          {showAdmin && (
            <Link href="/admin" className="min-h-11 font-extrabold text-ember underline underline-offset-4">
              Open the admin dashboard
            </Link>
          )}
          {isAdmin && (
            <form action={resetInvite}>
              <SubmitButton className="min-h-11 font-bold text-muted underline underline-offset-4" pendingText="Making a new link…">
                Make a new invite link (old one stops working)
              </SubmitButton>
            </form>
          )}
          {!isAdmin && (
            <form action={leaveFamily}>
              <SubmitButton className="min-h-11 font-bold text-muted underline underline-offset-4" pendingText="Leaving…">
                Leave {family.name}
              </SubmitButton>
            </form>
          )}
          <span className="flex gap-4 pt-1 text-[14px]">
            <Link href="/privacy" className="font-bold text-muted underline underline-offset-4">Privacy</Link>
            <Link href="/terms" className="font-bold text-muted underline underline-offset-4">Terms</Link>
          </span>
          <form action={signOut}>
            <SubmitButton className="min-h-11 font-bold text-muted underline underline-offset-4" pendingText="Signing out…">
              Sign out
            </SubmitButton>
          </form>
        </section>
      </div>
    </main>
  );
}
