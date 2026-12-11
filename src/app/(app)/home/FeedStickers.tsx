"use client";

import { useRef, useState, useTransition } from "react";
import { HeartIcon, SmileIcon } from "@/components/Icons";
import { StickerPicker } from "@/components/StickerPicker";
import { useT } from "@/components/LangProvider";
import type { FamilySticker } from "@/lib/types";
import { addStickerComment, setReaction, toggleHeart } from "../actions";

const HOLD_MS = 450;

/** Love button: tap to love, hold (or tap the smiley) to react with a sticker. */
export function LoveButton({
  postId,
  hearted,
  count,
  myReaction,
  familyStickers,
}: {
  postId: string;
  hearted: boolean;
  count: number;
  myReaction: string | null;
  familyStickers: FamilySticker[];
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);

  function down() {
    held.current = false;
    timer.current = setTimeout(() => {
      held.current = true;
      setOpen(true);
    }, HOLD_MS);
  }
  function up() {
    if (timer.current) clearTimeout(timer.current);
  }
  function pick(sticker: string | null, mediaPath: string | null) {
    setOpen(false);
    start(() => setReaction(postId, sticker, mediaPath));
  }

  return (
    <>
      <form action={toggleHeart}>
        <input type="hidden" name="postId" value={postId} />
        <input type="hidden" name="hearted" value={hearted ? "1" : "0"} />
        <button
          type="submit"
          aria-pressed={hearted}
          onPointerDown={down}
          onPointerUp={up}
          onPointerLeave={up}
          onPointerCancel={up}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (held.current) {
              e.preventDefault();
              held.current = false;
            }
          }}
          className={`inline-flex min-h-11 select-none items-center gap-1.5 rounded-full px-4 text-[16px] font-extrabold [-webkit-touch-callout:none] ${
            hearted ? "bg-ember text-white" : "border-[1.5px] border-line bg-white text-lid"
          }`}
        >
          <HeartIcon filled={hearted} />
          {hearted ? t.post.loved : t.post.love}
          {count > 0 && ` · ${count}`}
        </button>
      </form>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label={t.post.react}
        title={t.post.holdHint}
        className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-line bg-white text-muted disabled:opacity-60"
      >
        <SmileIcon size={22} />
      </button>
      {open && (
        <StickerPicker
          title={t.post.react}
          familyStickers={familyStickers}
          onClose={() => setOpen(false)}
          onPick={pick}
          extra={
            myReaction ? (
              <button type="button" onClick={() => pick(null, null)} className="min-h-11 self-start font-bold text-muted underline underline-offset-4">
                {t.post.removeReaction}
              </button>
            ) : null
          }
        />
      )}
    </>
  );
}

/** The smiley next to the comment box: answer with a sticker. */
export function CommentStickerButton({ postId, familyStickers }: { postId: string; familyStickers: FamilySticker[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label={t.post.stickerBtn}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted disabled:opacity-60"
      >
        <SmileIcon size={24} />
      </button>
      {open && (
        <StickerPicker
          title={t.post.stickerBtn}
          familyStickers={familyStickers}
          onClose={() => setOpen(false)}
          onPick={(sticker, mediaPath) => {
            setOpen(false);
            start(() => addStickerComment(postId, sticker, mediaPath));
          }}
        />
      )}
    </>
  );
}
