import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { CameraIcon, HeartIcon, TrophyIcon } from "@/components/Icons";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, card } from "@/components/ui";
import { challengeWeeks } from "@/lib/challenge";
import { getFamilyMembers, requireFamily } from "@/lib/family";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import type { Member } from "@/lib/types";
import { castVote } from "../actions";

export const metadata: Metadata = { title: "Games" };

type Entry = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  post_media: { storage_path: string; kind: "image" | "video"; position: number }[];
};
type Vote = { post_id: string; voter_id: string; week: string };

export default async function GamesPage() {
  const { family, me } = await requireFamily();
  const members = await getFamilyMembers(family.id);
  const byId = new Map<string, Member>(members.map((m) => [m.id, m]));
  const { current, previous, daysLeft } = challengeWeeks();

  const supabase = await createClient();
  const [{ data: entryRows }, { data: voteRows }] = await Promise.all([
    supabase
      .from("posts")
      .select("id, author_id, body, created_at, challenge_week, post_media(storage_path, kind, position)")
      .eq("family_id", family.id)
      .in("challenge_week", [current.key, previous.key])
      .order("created_at", { ascending: true }),
    supabase.from("challenge_votes").select("post_id, voter_id, week").eq("family_id", family.id).in("week", [current.key, previous.key]),
  ]);
  const all = (entryRows ?? []) as (Entry & { challenge_week: string })[];
  const votes = (voteRows ?? []) as Vote[];

  // Private photos: short-lived links for this page view (first photo of each entry).
  const firstMedia = (e: Entry) => [...e.post_media].sort((a, b) => a.position - b.position)[0];
  const paths = all.map(firstMedia).filter(Boolean).map((m) => m!.storage_path);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60 * 6);
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
  }

  const voteCount = (postId: string) => votes.filter((v) => v.post_id === postId).length;
  const entries = all.filter((e) => e.challenge_week === current.key);
  const myVote = votes.find((v) => v.week === current.key && v.voter_id === me.id)?.post_id;
  const iEntered = entries.some((e) => e.author_id === me.id);
  const adults = members.filter((m) => m.role !== "kid");
  const entrants = new Set(entries.map((e) => e.author_id));

  const lastWeek = all
    .filter((e) => e.challenge_week === previous.key)
    .map((e) => ({ e, n: voteCount(e.id) }))
    .sort((a, b) => b.n - a.n || a.e.created_at.localeCompare(b.e.created_at));
  const winner = lastWeek[0] && lastWeek[0].n > 0 ? lastWeek[0] : null;
  const winnerMedia = winner ? firstMedia(winner.e) : undefined;
  const winnerAuthor = winner ? byId.get(winner.e.author_id) : undefined;

  return (
    <main>
      <header className="px-5 pb-3 pt-6">
        <h1 className="font-display text-[26px] font-semibold leading-tight">Family games</h1>
        <p className="text-[14px] font-semibold text-muted">Play together, near or far</p>
      </header>

      <div className="flex flex-col gap-4 px-4">
        <section className="flex flex-col gap-3 rounded-[24px] bg-ember p-5 text-white">
          <p className="text-[13px] font-extrabold uppercase tracking-wider">
            Photo challenge · {current.startLabel}–{current.endLabel}
          </p>
          <h2 className="font-display text-[30px] font-semibold leading-tight">{current.prompt}</h2>
          <p className="text-[16px]">
            Everyone shares one photo. Vote for your favorite — the winner is crowned next week.{" "}
            {daysLeft === 0 ? "Last day!" : `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left.`}
          </p>
          <div className="flex items-center gap-3">
            <div className="flex">
              {adults.filter((m) => entrants.has(m.id)).slice(0, 6).map((m, i) => (
                <span key={m.id} className={`rounded-full ring-2 ring-ember ${i ? "-ml-2.5" : ""}`}>
                  <Avatar name={m.display_name} color={m.avatar_color} url={m.avatar_url} icon={m.avatar_icon} size={34} />
                </span>
              ))}
            </div>
            <p className="text-[15px] font-bold">
              {entries.length === 0 ? "No entries yet — be the first!" : `${entrants.size} of ${adults.length} entered`}
            </p>
          </div>
          {iEntered ? (
            <p className="rounded-2xl bg-white/15 px-4 py-3 font-bold">You&rsquo;re in! Now vote for a favorite below.</p>
          ) : (
            <Link href="/post/new?challenge=1" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-[17px] font-extrabold text-ember">
              <CameraIcon size={22} />
              Add my photo
            </Link>
          )}
        </section>

        {entries.length > 0 && (
          <section className={card}>
            <h2 className="mb-3 font-display text-[21px] font-semibold">This week&rsquo;s entries</h2>
            <ul className="grid grid-cols-2 gap-3">
              {entries.map((e) => {
                const who = byId.get(e.author_id);
                const m = firstMedia(e);
                const url = m ? urls.get(m.storage_path) : undefined;
                const mine = e.author_id === me.id;
                const voted = myVote === e.id;
                return (
                  <li key={e.id} className="flex flex-col gap-2">
                    <div className="aspect-square overflow-hidden rounded-2xl bg-peach">
                      {url &&
                        (m!.kind === "video" ? (
                          <video src={url} muted playsInline controls preload="metadata" className="h-full w-full object-cover" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={url} alt={`${who?.display_name ?? "A family member"}'s entry`} loading="lazy" className="h-full w-full object-cover" />
                        ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <Avatar name={who?.display_name ?? "?"} color={who?.avatar_color ?? "#7A4B35"} url={who?.avatar_url} icon={who?.avatar_icon} size={28} />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{mine ? "You" : who?.display_name}</span>
                      <span className="text-[14px] font-bold tabular-nums text-muted">{voteCount(e.id)}</span>
                    </div>
                    {!mine && (
                      <form action={castVote}>
                        <input type="hidden" name="postId" value={e.id} />
                        <SubmitButton
                          aria-pressed={voted}
                          className={`flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full text-[15px] font-extrabold ${
                            voted ? "bg-ember text-white" : "border-[1.5px] border-line bg-white text-lid"
                          }`}
                        >
                          <HeartIcon size={18} filled={voted} />
                          {voted ? "My favorite" : "Vote"}
                        </SubmitButton>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className={`${card} flex flex-col gap-3`}>
          <h2 className="flex items-center gap-2 font-display text-[21px] font-semibold">
            <TrophyIcon className="text-ember" /> Last week: {previous.prompt}
          </h2>
          {winner && winnerAuthor ? (
            <div className="flex items-center gap-3">
              {winnerMedia && urls.get(winnerMedia.storage_path) && winnerMedia.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urls.get(winnerMedia.storage_path)} alt="Winning photo" className="h-24 w-24 rounded-2xl object-cover" />
              ) : (
                <Avatar name={winnerAuthor.display_name} color={winnerAuthor.avatar_color} url={winnerAuthor.avatar_url} icon={winnerAuthor.avatar_icon} size={72} />
              )}
              <p className="text-[17px]">
                <b>{winner.e.author_id === me.id ? "You won!" : `${winnerAuthor.display_name} won!`}</b>
                <br />
                <span className="text-muted">
                  {winner.n} {winner.n === 1 ? "vote" : "votes"} · {lastWeek.length} {lastWeek.length === 1 ? "entry" : "entries"}
                </span>
              </p>
            </div>
          ) : (
            <p className="text-muted">
              {lastWeek.length ? "No votes last week — remember to vote this week!" : "No entries last week. This week is a fresh start!"}
            </p>
          )}
        </section>

        <section className={card}>
          <h2 className="font-display text-[21px] font-semibold">More games coming soon</h2>
          <p className="mt-1 text-muted">Family Trivia (questions about your own family) and a daily word puzzle with a family scoreboard.</p>
        </section>

        {!iEntered && entries.length > 0 && (
          <Link href="/post/new?challenge=1" className={btnPrimary}>
            <CameraIcon size={22} /> Add my photo
          </Link>
        )}
      </div>
    </main>
  );
}
