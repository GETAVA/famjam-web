"use client";

import { useState } from "react";
import { CloseIcon } from "./Icons";
import { FamSticker } from "./FamSticker";
import { useT } from "./LangProvider";
import { STICKER_IDS } from "@/lib/stickers";
import type { FamilySticker } from "@/lib/types";

/** A pop-up sheet of stickers: the FamJam pack and the family's own. */
export function StickerPicker({
  familyStickers,
  onPick,
  onClose,
  title,
  extra,
}: {
  familyStickers: FamilySticker[];
  onPick: (sticker: string, mediaPath: string | null) => void;
  onClose: () => void;
  title: string;
  extra?: React.ReactNode;
}) {
  const t = useT();
  const [tab, setTab] = useState<"famjam" | "family">("famjam");
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 flex items-end justify-center bg-lid/40" onClick={onClose}>
      <div
        className="flex max-h-[70dvh] w-full max-w-xl flex-col gap-3 rounded-t-[28px] bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <h2 className="mr-auto font-display text-[20px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t.stickers.cancel} className="flex h-11 w-11 items-center justify-center rounded-full">
            <CloseIcon />
          </button>
        </div>
        <div className="flex gap-2">
          {(["famjam", "family"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              aria-pressed={tab === k}
              className={`min-h-10 rounded-full px-4 text-[15px] font-extrabold ${tab === k ? "bg-ember text-white" : "bg-peach text-lid-soft"}`}
            >
              {k === "famjam" ? t.stickers.tabFamJam : t.stickers.tabFamily}
            </button>
          ))}
        </div>
        <div className="overflow-y-auto">
          {tab === "famjam" ? (
            <ul className="grid grid-cols-4 gap-1 sm:grid-cols-6">
              {STICKER_IDS.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => onPick(`fj:${id}`, null)} className="block w-full rounded-2xl p-1 active:bg-peach">
                    <FamSticker id={id} size={76} />
                  </button>
                </li>
              ))}
            </ul>
          ) : familyStickers.length ? (
            <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {familyStickers.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => onPick(`custom:${s.id}`, s.path)} className="block w-full rounded-2xl p-1 active:bg-peach">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {s.url && <img src={s.url} alt={s.label ?? t.stickers.open} className="aspect-square w-full" />}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-2 text-[15px] text-muted">{t.stickers.emptyFamily}</p>
          )}
        </div>
        {extra}
      </div>
    </div>
  );
}

/** Shows a sticker from a message, comment or reaction. */
export function StickerView({ sticker, url, size }: { sticker: string; url?: string | null; size: number }) {
  const t = useT();
  if (sticker.startsWith("fj:")) return <FamSticker id={sticker.slice(3)} size={size} />;
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={t.stickers.open} width={size} height={size} style={{ width: size, height: size }} /> : <span className="inline-block" style={{ width: size, height: size }} />;
}
