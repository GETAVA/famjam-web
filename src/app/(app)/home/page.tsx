import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { CameraIcon, PlusIcon } from "@/components/Icons";
import { JarLogo } from "@/components/JarLogo";
import { card } from "@/components/ui";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import type { FamilySticker, Member, Post } from "@/lib/types";
import { PostCard } from "./PostCard";
import { challengeWeeks } from "@/lib/challenge";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.home };
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ joined?: string }> }) {
  const { joined } = await searchParams;
  const { family, me, memberships } = await requireFamily();
  const t = await getT();
  const members = await getFamilyMembers(family.id);
  const byId = new Map<string, Member>(members.map((m) => [m.id, m]));

  const supabase = await createClient();
  const BASE =
    "id, family_id, author_id, body, created_at, challenge_week, challenge_prompt, post_media(id, storage_path, kind, width, height, position), hearts(member_id)";
  const feed = (cols: string) =>
    supabase.from("posts").select(cols).eq("family_id", family.id).order("created_at", { ascending: false }).limit(30);
  let { data, error } = await feed(`${BASE}, comments(id, author_id, body, created_at, sticker, media_path), post_reactions(member_id, sticker, media_path)`);
  // Before the feed-stickers database update is run, load the feed without stickers.
  if (error) ({ data, error } = await feed(`${BASE}, comments(id, author_id, body, created_at)`));
  const posts = (data ?? []) as unknown as Post[];

  const { data: stickerRows } = await supabase
    .from("family_stickers")
    .select("id, storage_path, label, created_by")
    .eq("family_id", family.id)
    .order("created_at", { ascending: false })
    .limit(200);

  // Photos are private: make short-lived links for this page view.
  const stickerPaths = [
    ...(stickerRows ?? []).map((s) => s.storage_path as string),
    ...posts.flatMap((p) => [...p.comments.map((c) => c.media_path), ...(p.post_reactions ?? []).map((r) => r.media_path)]),
  ].filter(Boolean) as string[];
  const paths = [...new Set([...posts.flatMap((p) => p.post_media.map((m) => m.storage_path)), ...stickerPaths])];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60 * 6);
    signed?.forEach((s) => s.signedUrl && s.path && urls.set(s.path, s.signedUrl));
  }
  for (const p of posts) {
    p.post_media.sort((a, b) => a.position - b.position);
    p.post_media.forEach((m) => (m.url = urls.get(m.storage_path)));
    p.comments.sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  const urlRecord = Object.fromEntries(urls);
  const familyStickers: FamilySticker[] = (stickerRows ?? []).map((s) => ({
    id: s.id as string,
    path: s.storage_path as string,
    url: urls.get(s.storage_path as string) ?? null,
    label: (s.label as string | null) ?? null,
    created_by: (s.created_by as string | null) ?? null,
  }));

  const adults = members.filter((m) => m.role === "admin" || m.role === "member");
  const activeCount = members.filter((m) => m.role !== "former").length;
  const meFull = byId.get(me.id);
  const week = challengeWeeks(new Date(), t.lang, family.kind).current;
  const { data: myEntry } = await supabase
    .from("posts")
    .select("id")
    .eq("family_id", family.id)
    .eq("author_id", me.id)
    .eq("challenge_week", week.key)
    .limit(1);
  const enteredChallenge = (myEntry ?? []).length > 0;
  const needsPicture = !me.avatar_path && !me.avatar_icon;

  return (
    <main>
      <header className="flex items-center gap-3 px-5 pb-3 pt-6">
        <JarLogo size={40} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[24px] font-semibold leading-tight">{family.name}</h1>
          <p className="text-[14px] font-semibold text-muted">
            {t.home.members(activeCount)}
          </p>
        </div>
        {memberships.length > 1 && (
          <Link href="/family" className="flex min-h-11 items-center rounded-full bg-peach px-4 text-[14px] font-extrabold text-lid-soft">
            {t.home.switchFamily}
          </Link>
        )}
      </header>

      <div className="flex flex-col gap-4 px-4">
        {joined && (
          <div role="status" className="rounded-[22px] bg-peach p-4 font-bold">
            {t.home.welcomeJoined(family.name)}
          </div>
        )}

        <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-1 pt-1">
          {adults.slice(0, 8).map((m) => (
            <div key={m.id} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
              <Avatar name={m.display_name} color={m.avatar_color} url={m.avatar_url} icon={m.avatar_icon} size={56} />
              <span className="w-full truncate text-center text-[13px] font-bold">
                {m.id === me.id ? t.common.you : m.display_name.split(" ")[0]}
              </span>
            </div>
          ))}
          <Link href="/family" className="flex w-16 shrink-0 flex-col items-center gap-1.5">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[#E8A57E] bg-peach text-ember">
              <PlusIcon />
            </span>
            <span className="text-[13px] font-bold text-ember">{t.home.invite}</span>
          </Link>
        </div>

        {needsPicture && (
          <Link href={`/profile?member=${me.id}`} className="flex items-center gap-3 rounded-[22px] bg-peach p-4">
            <Avatar name={me.display_name} color={me.avatar_color} size={48} />
            <span className="flex-1">
              <b className="block">{t.home.addPhoto}</b>
              <span className="text-[15px] text-muted">{t.home.addPhotoSub}</span>
            </span>
            <span className="font-extrabold text-ember">{t.home.add}</span>
          </Link>
        )}

        {!enteredChallenge && (
          <Link href="/games" className="flex items-center gap-3 rounded-[22px] bg-ember p-4 text-white">
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-extrabold uppercase tracking-wider">{t.home.challengeBanner}</span>
              <span className="block truncate font-display text-[21px] font-semibold">{week.prompt}</span>
            </span>
            <span className="shrink-0 rounded-full bg-white px-4 py-2 font-extrabold text-ember">{t.home.play}</span>
          </Link>
        )}

        <Link href="/post/new" className={`${card} flex items-center gap-3`}>
          <Avatar name={me.display_name} color={me.avatar_color} url={meFull?.avatar_url} icon={me.avatar_icon} size={42} />
          <span className="flex min-h-12 flex-1 items-center rounded-full border-[1.5px] border-line bg-cream px-4 font-semibold text-muted">
            {t.home.sharePrompt}
          </span>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-peach text-lid-soft" aria-hidden="true">
            <CameraIcon size={22} />
          </span>
        </Link>

        {posts.length === 0 ? (
          <div className={`${card} text-center`}>
            <h2 className="font-display text-[22px] font-semibold">{t.home.emptyTitle}</h2>
            <p className="mt-1 text-muted">{t.home.emptyBody}</p>
          </div>
        ) : (
          posts.map((p) => <PostCard key={p.id} post={p} members={byId} me={me} t={t} familyStickers={familyStickers} urls={urlRecord} />)
        )}
      </div>
    </main>
  );
}
