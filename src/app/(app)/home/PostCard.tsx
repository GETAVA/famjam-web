import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { ChatIcon, HeartIcon, SendIcon } from "@/components/Icons";
import { SubmitButton } from "@/components/SubmitButton";
import { card } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import type { Member, Post } from "@/lib/types";
import { addComment, deletePost, toggleHeart } from "../actions";

type Props = { post: Post; members: Map<string, Member>; me: Member };

export function PostCard({ post, members, me }: Props) {
  const author = members.get(post.author_id);
  const authorName = author?.display_name ?? "Former member";
  const hearted = post.hearts.some((h) => h.member_id === me.id);
  const heartNames = post.hearts
    .map((h) => (h.member_id === me.id ? "You" : members.get(h.member_id)?.display_name))
    .filter(Boolean) as string[];
  const canDelete = post.author_id === me.id || me.role === "admin";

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
            <time dateTime={post.created_at}>{timeAgo(post.created_at)}</time>
          </p>
        </div>
        {canDelete && (
          <form action={deletePost}>
            <input type="hidden" name="postId" value={post.id} />
            <SubmitButton
              className="min-h-11 rounded-xl px-2 text-[14px] font-bold text-muted"
              aria-label="Delete this post"
              pendingText="Deleting…"
            >
              Delete
            </SubmitButton>
          </form>
        )}
      </header>

      {post.challenge_prompt && (
        <Link href="/games" className="self-start rounded-full bg-peach px-3 py-1 text-[14px] font-extrabold text-lid-soft">
          Photo challenge: {post.challenge_prompt}
        </Link>
      )}
      {post.body && <p className="whitespace-pre-wrap text-[17px] leading-relaxed">{post.body}</p>}

      {post.post_media.length > 0 && (
        <div className={post.post_media.length > 1 ? "grid grid-cols-2 gap-1.5" : ""}>
          {post.post_media.map((m) =>
            !m.url ? (
              <div key={m.id} className="flex aspect-square items-center justify-center rounded-2xl bg-peach text-muted">
                Unavailable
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
                alt={`Photo shared by ${authorName}`}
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
        <form action={toggleHeart}>
          <input type="hidden" name="postId" value={post.id} />
          <input type="hidden" name="hearted" value={hearted ? "1" : "0"} />
          <SubmitButton
            aria-pressed={hearted}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[16px] font-extrabold ${
              hearted ? "bg-ember text-white" : "border-[1.5px] border-line bg-white text-lid"
            }`}
          >
            <HeartIcon filled={hearted} />
            {hearted ? "Loved" : "Love"}
            {post.hearts.length > 0 && ` · ${post.hearts.length}`}
          </SubmitButton>
        </form>
        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-muted">
          <ChatIcon size={18} />
          {post.comments.length}
        </span>
      </div>

      {heartNames.length > 0 && (
        <p className="text-[14px] text-muted">
          Loved by {heartNames.slice(0, 3).join(", ")}
          {heartNames.length > 3 && ` and ${heartNames.length - 3} more`}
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
                  <b>{who?.display_name ?? "Former member"}</b>{" "}
                  <span className="text-[13px] text-muted">{timeAgo(c.created_at)}</span>
                  <br />
                  <span className="whitespace-pre-wrap break-words">{c.body}</span>
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <form action={addComment} className="flex items-center gap-2">
        <input type="hidden" name="postId" value={post.id} />
        <label className="sr-only" htmlFor={`c-${post.id}`}>
          Write a comment
        </label>
        <input
          id={`c-${post.id}`}
          name="body"
          required
          maxLength={2000}
          autoComplete="off"
          placeholder="Write a comment…"
          className="min-h-11 min-w-0 flex-1 rounded-full border-[1.5px] border-line bg-cream px-4 text-[16px] focus:border-ember focus:outline-none"
        />
        <SubmitButton
          aria-label="Send comment"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ember text-white"
        >
          <SendIcon size={20} />
        </SubmitButton>
      </form>
    </article>
  );
}
