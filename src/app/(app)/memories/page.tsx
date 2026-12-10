import type { Metadata } from "next";
import Link from "next/link";
import { CameraIcon, PlayIcon } from "@/components/Icons";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, card } from "@/components/ui";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { groupByMonth, isMonthKey, monthKey, monthLabel, onThisDay, type MemoryItem } from "@/lib/memories";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { shareMemory } from "../actions";
import { CollageActions } from "./CollageActions";

export const metadata: Metadata = { title: "Memories" };

const GRID_LIMIT = 60;

type Row = {
  id: string;
  post_id: string;
  storage_path: string;
  kind: "image" | "video";
  created_at: string;
  posts: { author_id: string; body: string } | null;
};

export default async function MemoriesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month } = await searchParams;
  const { family } = await requireFamily();
  const members = await getFamilyMembers(family.id);
  const nameOf = (id: string) => members.find((m) => m.id === id)?.display_name ?? "Former member";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("post_media")
    .select("id, post_id, storage_path, kind, created_at, posts!post_media_post_id_fkey(author_id, body)")
    .eq("family_id", family.id)
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(`Couldn't load memories: ${error.message}`);

  const items: MemoryItem[] = ((data ?? []) as unknown as Row[])
    .filter((r) => r.posts)
    .map((r) => ({
      id: r.id,
      post_id: r.post_id,
      storage_path: r.storage_path,
      kind: r.kind,
      created_at: r.created_at,
      author_id: r.posts!.author_id,
      body: r.posts!.body,
    }));

  const months = groupByMonth(items);
  const thisMonth = monthKey(new Date());
  const selectedKey = isMonthKey(month) && months.some((m) => m.key === month) ? month : (months[0]?.key ?? thisMonth);
  const selected = months.find((m) => m.key === selectedKey)?.items ?? [];
  const photos = selected.filter((i) => i.kind === "image");
  const people = new Set(selected.map((i) => i.author_id)).size;
  const memories = onThisDay(items);
  const memory = memories[0];

  // Private files: short-lived links for only what this page shows.
  const shown = [...photos.slice(0, 6), ...selected.slice(0, GRID_LIMIT), ...(memory ? [memory.item] : [])];
  const paths = [...new Set(shown.map((i) => i.storage_path))];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60 * 6);
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
  }
  const url = (i: MemoryItem) => urls.get(i.storage_path);

  const collage = photos.slice(0, 6);
  const extra = photos.length - collage.length;
  const label = monthLabel(selectedKey);

  return (
    <main>
      <header className="px-5 pb-3 pt-6">
        <h1 className="font-display text-[26px] font-semibold leading-tight">Memories</h1>
        <p className="text-[14px] font-semibold text-muted">Your family&rsquo;s jar of moments</p>
      </header>

      <div className="flex flex-col gap-4 px-4">
        {memory && url(memory.item) && (
          <section className={`${card} flex items-center gap-3`}>
            {memory.item.kind === "video" ? (
              <video src={url(memory.item)} muted playsInline preload="metadata" className="h-24 w-24 shrink-0 rounded-2xl bg-peach object-cover" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url(memory.item)} alt={`Photo shared by ${nameOf(memory.item.author_id)}`} className="h-24 w-24 shrink-0 rounded-2xl bg-peach object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-extrabold uppercase tracking-wider text-ember">
                On this day · {memory.yearsAgo} {memory.yearsAgo === 1 ? "year" : "years"} ago
              </p>
              <p className="line-clamp-2 text-[16px] font-bold">
                {memory.item.body || `Shared by ${nameOf(memory.item.author_id)}`}
              </p>
              <form action={shareMemory} className="mt-1.5">
                <input type="hidden" name="postId" value={memory.item.post_id} />
                <input type="hidden" name="years" value={memory.yearsAgo} />
                <SubmitButton className="min-h-11 rounded-full border-[1.5px] border-line bg-white px-4 text-[15px] font-extrabold text-lid" pendingText="Sharing…">
                  Share with family
                </SubmitButton>
              </form>
            </div>
          </section>
        )}

        {items.length === 0 ? (
          <section className={`${card} flex flex-col items-start gap-3`}>
            <h2 className="font-display text-[22px] font-semibold">Your jar is empty — for now</h2>
            <p className="text-muted">
              Every photo and video your family shares lands here, sorted by month. Each month gets its own collage you can
              share, and past years come back as &ldquo;On this day&rdquo; memories.
            </p>
            <Link href="/post/new" className={btnPrimary}>
              <CameraIcon size={22} /> Share the first photo
            </Link>
          </section>
        ) : (
          <>
            {months.length > 1 && (
              <nav aria-label="Months" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {months.map((m) => (
                  <Link
                    key={m.key}
                    href={`/memories?month=${m.key}`}
                    aria-current={m.key === selectedKey ? "true" : undefined}
                    className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[15px] font-extrabold ${
                      m.key === selectedKey ? "bg-ember text-white" : "border-[1.5px] border-line bg-white text-lid"
                    }`}
                  >
                    {monthLabel(m.key)}
                  </Link>
                ))}
              </nav>
            )}

            <section className={`${card} flex flex-col gap-3`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[22px] font-semibold">Our {label}</h2>
                <span className="rounded-full bg-[#E3F0E3] px-3 py-1 text-[13px] font-extrabold text-online">Made for you</span>
              </div>

              {collage.length > 0 ? (
                <div className="grid grid-cols-3 gap-1.5">
                  {collage.map((p, i) => {
                    const big = i === 0 && collage.length >= 3;
                    const last = i === collage.length - 1 && extra > 0;
                    return (
                      <div
                        key={p.id}
                        className={`relative overflow-hidden rounded-2xl bg-peach ${big ? "col-span-2 row-span-2" : ""} ${
                          collage.length < 3 ? "col-span-3 aspect-[4/3]" : "aspect-square"
                        }`}
                      >
                        {url(p) && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={url(p)} alt={`Photo shared by ${nameOf(p.author_id)}`} loading="lazy" className="h-full w-full object-cover" />
                        )}
                        {last && (
                          <span className="absolute inset-0 flex items-center justify-center bg-lid/80 font-display text-[24px] font-semibold text-white">
                            +{extra}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted">Only videos this month — collages are made from photos.</p>
              )}

              <p className="text-[15px] text-muted">
                {photos.length} {photos.length === 1 ? "photo" : "photos"}
                {selected.length > photos.length &&
                  ` and ${selected.length - photos.length} ${selected.length - photos.length === 1 ? "video" : "videos"}`}{" "}
                from {people} family {people === 1 ? "member" : "members"}
              </p>
              <CollageActions
                urls={collage.map(url).filter((u): u is string => Boolean(u))}
                title={`Our ${label}`}
                subtitle={family.name}
                fileName={`FamJam ${label}.jpg`}
                familyId={family.id}
              />
            </section>

            <section className={card}>
              <h2 className="mb-3 font-display text-[21px] font-semibold">Everything from {label}</h2>
              <ul className="grid grid-cols-3 gap-1.5">
                {selected.slice(0, GRID_LIMIT).map((m) => (
                  <li key={m.id} className="relative aspect-square overflow-hidden rounded-xl bg-peach">
                    {url(m) &&
                      (m.kind === "video" ? (
                        <>
                          <video src={url(m)} muted playsInline controls preload="metadata" className="h-full w-full object-cover" />
                          <span className="pointer-events-none absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-lid/70 text-white">
                            <PlayIcon size={14} />
                          </span>
                        </>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url(m)} alt={`Photo shared by ${nameOf(m.author_id)}`} loading="lazy" className="h-full w-full object-cover" />
                      ))}
                  </li>
                ))}
              </ul>
              {selected.length > GRID_LIMIT && (
                <p className="mt-3 text-[14px] text-muted">Showing the newest {GRID_LIMIT} of {selected.length}.</p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
