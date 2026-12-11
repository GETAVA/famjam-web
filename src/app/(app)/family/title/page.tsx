import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { BackIcon, CloseIcon } from "@/components/Icons";
import { SubmitButton } from "@/components/SubmitButton";
import { card } from "@/components/ui";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { presetsFor } from "@/lib/titles";
import { CustomTitleForm } from "./CustomTitleForm";
import { deleteCustomTitleAction, setTitleAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titlePicker.pickSelf };
}

export default async function TitlePage({ searchParams }: { searchParams: Promise<{ member?: string }> }) {
  const { member } = await searchParams;
  const { family, me } = await requireFamily();
  const t = await getT();
  const members = await getFamilyMembers(family.id);
  const target = members.find((m) => m.id === (member ?? me.id) && m.role !== "former");
  if (!target) redirect("/family");
  const isSelf = target.id === me.id;
  const { data: custom } = await (await createClient())
    .from("group_titles")
    .select("id, label, created_by")
    .eq("family_id", family.id)
    .order("created_at", { ascending: false });
  const presets = presetsFor(family.kind);

  const option = (value: string, label: string, emoji?: string) => {
    const current = (target.title ?? "") === value;
    return (
      <form key={value} action={setTitleAction}>
        <input type="hidden" name="memberId" value={target.id} />
        <input type="hidden" name="title" value={value} />
        <SubmitButton
          aria-pressed={current}
          className={`flex min-h-12 w-full items-center gap-2 rounded-2xl border-2 px-3 text-left text-[15px] font-extrabold ${
            current ? "border-ember bg-peach" : "border-line bg-white"
          }`}
        >
          {emoji && <span aria-hidden="true" className="text-[20px]">{emoji}</span>}
          <span className="min-w-0 flex-1">{label}</span>
          {current && <span className="text-[12px] font-bold text-ember">{t.titlePicker.current}</span>}
        </SubmitButton>
      </form>
    );
  };

  return (
    <main className="flex flex-col pb-6">
      <header className="flex items-center gap-2 px-3 pb-2 pt-4">
        <Link href="/family" aria-label={t.common.back} className="flex h-12 w-12 items-center justify-center rounded-full">
          <BackIcon />
        </Link>
        <h1 className="font-display text-[22px] font-semibold">
          {isSelf ? t.titlePicker.pickSelf : t.titlePicker.pickOther(target.display_name.split(" ")[0] ?? target.display_name)}
        </h1>
      </header>

      <div className="flex flex-col gap-4 px-4">
        <div className="flex items-center gap-3">
          <Avatar name={target.display_name} color={target.avatar_color} url={target.avatar_url} icon={target.avatar_icon} size={56} />
          <p className="text-[15px] text-muted">{family.kind === "friends" ? t.titlePicker.subFriends : t.titlePicker.subFamily}</p>
        </div>

        <section className={`${card} grid grid-cols-1 gap-2 sm:grid-cols-2`}>
          {family.kind === "family" && option("", t.titlePicker.none)}
          {presets.map((p) => (
            option(`t:${p.key}`, t.lang === "es" ? p.es : p.en, p.emoji)
          ))}
        </section>

        <section className={`${card} flex flex-col gap-3`}>
          <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-muted">{t.titlePicker.ours}</h2>
          {(custom ?? []).length > 0 && (
            <ul className="flex flex-col gap-2">
              {(custom ?? []).map((c) => (
                <li key={c.id} className="flex items-center gap-2">
                  <div className="flex-1">
                    {option(`c:${c.label}`, c.label as string, "✨")}
                  </div>
                  {(c.created_by === me.id || me.role === "admin") && (
                    <form action={deleteCustomTitleAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <SubmitButton aria-label={t.titlePicker.deleteCustom} className="flex h-11 w-11 items-center justify-center rounded-full text-muted">
                        <CloseIcon size={18} />
                      </SubmitButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
          <CustomTitleForm memberId={target.id} />
        </section>
      </div>
    </main>
  );
}
