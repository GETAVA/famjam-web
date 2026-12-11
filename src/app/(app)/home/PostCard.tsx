import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { ChatIcon, SendIcon } from "@/components/Icons";
import { SubmitButton } from "@/components/SubmitButton";
import { card } from "@/components/ui";
import { timeAgo, type Dict } from "@/lib/i18n";
import { localizePrompt } from "@/lib/challenge";
import { TitleBadge } from "@/components/TitleBadge";
import type { FamilySticker, Member, Post } from "@/lib/types";
import { addComment, deletePost } from "../actions";
import { CommentStickerButton, LoveButton } from "./FeedStickers";
import { StickerView } from "@/components/StickerPicker";

type Props = {
  post: Post;
  members: Map<string, Member>;
  me: Member;
  t: Dict;
  familyStickers: FamilySticker[];
  urls: Record<string, string>;
};

export function PostCard({ post, members, me, t, familyStickers, urls }: Props) {
  const author = members.get(post.author_id);
  const authorName = author?.display_name ?? t.common.formerMember;
  const hearted = post.hearts.some((h) => h.member_id === me.id);
  const heartNames = post.hearts
    .map((h) => (h.member_id === me.id ? t.post.youObj : members.get(h.member_id)?.display_name))
    .filter(Boolean) as string[];
  const canDelete = post.author_id === me.id || me.role === "admin";
  const reactions = post.post_reactions ?? [];
  // Same sticker from several people shows once, with a count.
  const grouped = [...reactions.reduce((acc, r) => {
    const g = acc.get(r.sticker) ?? { sticker: r.sticker, media_path: r.media_path, names: [] as string[], mine: false };
    g.names.push(r.member_id === me.id ? t.common.you : (members.get(r.member_id)?.display_name ?? t.common.formerMember));
    g.mine ||= r.member_id === me.id;
    acc.set(r.sticker, g);
    return acc;
  }, new Map<string, { sticker: string; media_path: string | null; names: string[]; mine: boolean }>()).values()];

  return (
    <article className={`${card} flex flex-col gap-3`}>
      <header className="flex items-center gap-3">
        <Avatar name={authorName} color={author?.avatar_color ?? "#7A4B35"} url={author?.avatar_url} icon={author?.avatar_icon} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-extrabold">
            {authorName}
            {author?.relationship && <span className="font-semibold text-muted"> · {author.relationship}</span>}
          </p>
          <p className="text-[14px] text-muted">
            <time dateTime={post.created_at}>{timeAgo(post.created_at, t)}</time>
          </p>
          {author?.title && <TitleBadge title={author.title} lang={t.lang} className="mt-0.5" />}
        </div>
        {canDelete && (
          <form action={deletePost}>
            <input type="hidden" name="postId" value={post.id} />
            <SubmitButton
              className="min-h-11 rounded-xl px-2 text-[14px] font-bold text-muted"
              aria-label={t.post.deleteLabel}
              pendingText={t.post.deleting}
            >
              {t.post.delete}
            </SubmitButton>
          </form>
        )}
      </header>

      {post.challenge_prompt && (
        <Link href="/games" className="self-start rounded-full bg-peach px-3 py-1 text-[14px] font-extrabold text-lid-soft">
          {t.post.challenge(localizePrompt(post.challenge_prompt, t.lang))}
        </Link>
      )}
      {post.body && <p className="whitespace-pre-wrap text-[17px] leading-relaxed">{post.body}</p>}

      {post.post_media.length > 0 && (
        <div className={post.post_media.length > 1 ? "grid grid-cols-2 gap-1.5" : ""}>
          {post.post_media.map((m) =>
            !m.url ? (
              <div key={m.id} className="flex aspect-square items-center justify-center rounded-2xl bg-peach text-muted">
                {t.common.unavailable}
              </div>
            ) : m.kind === "video" ? (
              <video
                key={m.id}
                src={m.url}
                controls
                playsInline
                preload="metadata"
                className="w-full rounded-2xl bg-black"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={m.id}
                src={m.url}
                alt={t.common.photoBy(authorName)}
                loading="lazy"
                width={m.width ?? undefined}
                height={m.height ?? undefined}
                className={`w-full rounded-2xl bg-peach object-cover ${post.post_media.length > 1 ? "aspect-square" : "h-auto"}`}
              />
            ),
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <LoveButton
          postId={post.id}
          hearted={hearted}
          count={post.hearts.length}
          myReaction={reactions.find((r) => r.member_id === me.id)?.sticker ?? null}
          familyStickers={familyStickers}
        />
        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-muted">
          <ChatIcon size={18} />
          {post.comments.length}
        </span>
      </div>

      {grouped.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {grouped.map((g) => (
            <li
              key={g.sticker}
              title={g.names.join(", ")}
              className={`relative rounded-2xl p-0.5 ${g.mine ? "bg-peach ring-2 ring-ember/40" : "bg-cream"}`}
            >
              <StickerView sticker={g.sticker} url={g.media_path ? urls[g.media_path] : null} size={44} />
              {g.names.length > 1 && (
                <span className="absolute -bottom-1 -right-1 rounded-full bg-ember px-1.5 text-[11px] font-extrabold text-white">
                  {g.names.length}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {heartNames.length > 0 && (
        <p className="text-[14px] text-muted">
          {t.post.lovedBy} {heartNames.slice(0, 3).join(", ")}
          {heartNames.length > 3 && t.post.andMore(heartNames.length - 3)}
        </p>
      )}

      {post.comments.length > 0 && (
        <ul className="flex flex-col gap-2">
          {post.comments.map((c) => {
            const who = members.get(c.author_id);
            return (
              <li key={c.id} className="flex gap-2.5 rounded-2xl bg-cream p-3">
                <Avatar name={who?.display_name ?? "?"} color={who?.avatar_color ?? "#7A4B35"} url={who?.avatar_url} icon={who?.avatar_icon} size={34} />
                <p className="min-w-0 text-[16px] leading-snug">
                  <b>{who?.display_name ?? t.common.formerMember}</b>{" "}
                  <span className="text-[13px] text-muted">{timeAgo(c.created_at, t)}</span>
                  <br />
                  {c.sticker ? (
                    <span className="mt-1 block">
                      <StickerView sticker={c.sticker} url={c.media_path ? urls[c.media_path] : null} size={84} />
                    </span>
                  ) : (
                    <span className="whitespace-pre-wrap break-words">{c.body}</span>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <form action={addComment} className="flex items-center gap-1.5">
        <CommentStickerButton postId={post.id} familyStickers={familyStickers} />
        <input type="hidden" name="postId" value={post.id} />
        <label className="sr-only" htmlFor={`c-${post.id}`}>
          {t.post.writeComment}
        </label>
        <input
          id={`c-${post.id}`}
          name="body"
          required
          maxLength={2000}
          autoComplete="off"
          placeholder={t.post.commentPh}
          className="min-h-11 min-w-0 flex-1 rounded-full border-[1.5px] border-line bg-cream px-4 text-[16px] focus:border-ember focus:outline-none"
        />
        <SubmitButton
          aria-label={t.post.sendComment}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ember text-white"
        >
          <SendIcon size={20} />
        </SubmitButton>
      </form>
    </article>
  );
}
