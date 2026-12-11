"use client";

import { useT } from "./LangProvider";
import { isStickerId, stickerSvg } from "@/lib/stickers";

/** One FamJam sticker, with its words in the viewer's language. */
export function FamSticker({ id, size = 140 }: { id: string; size?: number }) {
  const t = useT();
  if (!isStickerId(id)) return null;
  const caption = t.stickers.text[id] ?? id;
  return (
    <span
      role="img"
      aria-label={t.stickers.alt(caption)}
      className="inline-block"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: stickerSvg(id, caption) }}
    />
  );
}
