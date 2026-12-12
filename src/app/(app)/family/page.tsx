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
import { removeMember, resetInvite } from "../actions";
import { NotificationSettings } from "./NotificationSettings";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PREFS, type Prefs } from "@/lib/push-types";
import { AddKidForm } from "./AddKidForm";
import { TitleBadge } from "@/components/TitleBadge";
import { InviteCard } from "./InviteCard";
import { getT } from "@/lib/i18n/server";
import { LanguagePicker } from "@/components/LanguageToggle";
import { adminClient } from "@/lib/supabase/admin";
import { switchFamily } from "./switch-actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.family };
}

export default async function FamilyPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: isNew } = await searchParams;
  const { family, me, memberships } = await requireFamily();
  const t = await getT();
  const members = await getFamilyMembers(family.id);
  const adults = members.filter((m) => m.role === "admin" || m.role === "member");
  const kids = members.filter((m) => m.role === "kid");
  const isAdmin = me.role === "admin";
  const inviteLink = `${siteUrl()}/join/${family.invite_code}`;
  const showAdmin = await isAppAdmin();
  const allowance = await getAllowance();
  const nameOf = (id: string | null) => members.find((m) => m.id === id)?.display_name;
  const user = await getUser();
  const activeCount = members.filter((m) => m.role !== "former").length;
  const { data: prefRow } = await (await createClient()).from("notification_prefs").select("*").maybeSingle();
  const prefs: Prefs = { ...DEFAULT_PREFS, ...(prefRow ?? {}) };
  // Who has notifications turned on (a phone signed up for them), shown as a bell.
  const adultUserIds = adults.map((m) => m.user_id).filter((u): u is string => Boolean(u));
  const db = adminClient();
  const belled = new Set<string>();
  if (db && adultUserIds.length) {
    const { data: subs } = await db.from("push_subscriptions").select("user_id").in("user_id", adultUserIds);
    (subs ?? []).forEach((s) => belled.add(s.user_id as string));
  }
  // Opens an email to support with the details we need to find the account.
  const helpHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.family.helpSubject)}&body=${encodeURIComponent(
    t.family.helpTemplate(user?.email ?? "", me.display_name, family.name),
  )}`;

  function Row({ m }: { m: Member }) {
    const canRemove =
      m.id !== me.id && (isAdmin || (m.role === "kid" && m.managed_by === me.id));
    const canEdit = m.id === me.id || (m.role === "kid" && m.managed_by === me.id);
    const sub =
      m.role === "kid"
        ? [m.relationship, nameOf(m.managed_by) && t.family.managedBy(nameOf(m.managed_by)!)].filter(Boolean).join(" · ")
        : [m.relationship, m.role === "admin" && t.family.familyAdmin].filter(Boolean).join(" · ");
    return (
      <li className="flex items-center gap-3 border-t border-[#F8E8DC] py-2.5 first:border-t-0">
        <Avatar name={m.display_name} color={m.avatar_color} url={m.avatar_url} icon={m.avatar_icon} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-extrabold">
            {m.display_name}
            {m.id === me.id && <span className="font-semibold text-muted"> {t.common.youParen}</span>}
            {m.user_id && belled.has(m.user_id) && (
              <span role="img" aria-label={t.family.notifOn} title={t.family.notifOn} className="pl-1.5 text-[15px]">
                🔔
              </span>
            )}
          </p>
          {sub && <p className="truncate text-[14px] text-muted">{sub}</p>}
          <Link href={`/family/title?member=${m.id}`} className="mt-0.5 inline-flex min-h-8 max-w-full items-center">
            {m.title ? (
              <TitleBadge title={m.title} lang={t.lang} />
            ) : (
              <span className="rounded-full border border-dashed border-[#E8A57E] px-2 py-0.5 text-[12px] font-extrabold text-ember">
                + {t.family.titleBtn}
              </span>
            )}
          </Link>
        </div>
        {canEdit && (
          <Link href={`/profile?member=${m.id}`} className="flex min-h-11 items-center px-2 text-[14px] font-extrabold text-ember">
            {t.common.edit}
          </Link>
        )}
        {canRemove && (
          <form action={removeMember}>
            <input type="hidden" name="memberId" value={m.id} />
            <SubmitButton className="min-h-11 px-2 text-[14px] font-bold text-muted" pendingText={t.common.removing}>
              {t.common.remove}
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
          <p className="text-[14px] font-semibold text-muted">{t.family.onlyThese}</p>
        </div>
        <p className="shrink-0 rounded-xl bg-peach px-3 py-1.5 text-center text-[13px] font-extrabold leading-tight text-lid-soft">
          {t.family.plans[family.plan] ?? family.plan}
          <br />
          {t.family.ofLimit(activeCount, family.member_limit)}
        </p>
      </header>

      <div className="flex flex-col gap-4 px-4">
        {isNew && (
          <div role="status" className="rounded-[22px] bg-white p-4 font-bold shadow-[0_2px_10px_rgba(67,20,7,0.06)]">
            {t.family.ready}
          </div>
        )}

        <InviteCard link={inviteLink} familyName={family.name} senderName={me.display_name} familyId={family.id} />

        <section className={card}>
          <h2 className="pb-1 text-[13px] font-extrabold uppercase tracking-wider text-muted">{t.family.members}</h2>
          <ul>{adults.map((m) => <Row key={m.id} m={m} />)}</ul>
          <p className="pt-2 text-[13px] font-semibold text-muted">{t.family.bellNote}</p>
        </section>

        {family.kind === "family" && (
          <section className={card}>
            <h2 className="pb-1 text-[13px] font-extrabold uppercase tracking-wider text-muted">{t.family.kids}</h2>
            {kids.length > 0 ? (
              <ul className="mb-3">{kids.map((m) => <Row key={m.id} m={m} />)}</ul>
            ) : (
              <p className="mb-3 text-muted">{t.family.addKidsHint}</p>
            )}
            <AddKidForm />
          </section>
        )}

        <section className={card}>
          <h2 className="pb-2 text-[13px] font-extrabold uppercase tracking-wider text-muted">{t.family.yourFamilies}</h2>
          {memberships.length > 1 && (
            <ul className="flex flex-col gap-2">
              {memberships.map((m) => (
                <li key={m.family_id}>
                  <form action={switchFamily}>
                  <input type="hidden" name="familyId" value={m.family_id} />
                  <button
                    type="submit"
                    aria-current={m.family_id === family.id ? "true" : undefined}
                    className={`flex min-h-12 w-full items-center justify-between rounded-2xl px-4 text-left font-extrabold ${
                      m.family_id === family.id ? "bg-ember text-white" : "bg-cream text-lid"
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      {m.families.kind === "friends" ? "👯 " : "👨‍👩‍👧 "}
                      {m.families.name}
                    </span>
                    <span className="shrink-0 pl-2 text-[13px] font-bold opacity-80">
                      {m.family_id === family.id ? t.family.viewing : t.family.kindLabel[m.families.kind ?? "family"]}
                    </span>
                  </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-col gap-2">
            <Link href={allowance.atLimit ? "/unlimited?reason=start" : "/welcome?another=1"} className={`${btnSoft} w-full`}>
              {t.family.startAnother}
            </Link>
            <Link
              href={allowance.groupsAtLimit ? "/unlimited?reason=start&kind=friends" : "/welcome?another=1&kind=friends"}
              className={`${btnSoft} w-full`}
            >
              {t.family.startGroup}
            </Link>
          </div>
          <p className="mt-2 text-[14px] text-muted">
            {allowance.plan === "unlimited"
              ? t.family.unlimitedNote
              : `${t.family.freeNote(allowance.families)} ${t.family.groupsNote(allowance.groups)}`}
          </p>
        </section>

        <section className={`${card} flex flex-col items-start gap-2`}>
          <h2 className="font-display text-[21px] font-semibold">{t.family.helpTitle}</h2>
          <p className="text-muted">{t.family.helpBody}</p>
          <a href={helpHref} className={`${btnSoft} w-full`}>
            {t.family.helpEmail(CONTACT_EMAIL)}
          </a>
        </section>

        <section id="notifications" className={`${card} flex flex-col gap-3`}>
          <h2 className="font-display text-[21px] font-semibold">{t.notifSettings.title}</h2>
          <NotificationSettings initialPrefs={prefs} />
        </section>

        <section className={`${card} flex flex-col gap-3`}>
          <h2 className="font-display text-[21px] font-semibold">
            {t.lang === "es" ? "Idioma · Language" : "Language · Idioma"}
          </h2>
          <LanguagePicker />
        </section>

        <section className="flex flex-col items-start gap-1 px-1 pb-4">
          {showAdmin && (
            <Link href="/admin" className="min-h-11 font-extrabold text-ember underline underline-offset-4">
              {t.family.openAdmin}
            </Link>
          )}
          {isAdmin && (
            <form action={resetInvite}>
              <SubmitButton className="min-h-11 font-bold text-muted underline underline-offset-4" pendingText={t.family.makingLink}>
                {t.family.newLink}
              </SubmitButton>
            </form>
          )}
          <Link href="/family/leave" className="flex min-h-11 items-center font-bold text-muted underline underline-offset-4">
            {t.family.leave(family.name)}
          </Link>
          <span className="flex gap-4 pt-1 text-[14px]">
            <Link href="/privacy" className="font-bold text-muted underline underline-offset-4">{t.common.privacy}</Link>
            <Link href="/terms" className="font-bold text-muted underline underline-offset-4">{t.common.terms}</Link>
          </span>
          <form action={signOut}>
            <SubmitButton className="min-h-11 font-bold text-muted underline underline-offset-4" pendingText={t.common.signingOut}>
              {t.common.signOut}
            </SubmitButton>
          </form>
          <Link href="/account/delete" className="flex min-h-11 items-center text-[14px] font-bold text-muted underline underline-offset-4">
            {t.account.link}
          </Link>
        </section>
      </div>
    </main>
  );
}
