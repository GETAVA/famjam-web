"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LangProvider";
import { btnPrimary, btnSecondary, field, label as labelCls } from "@/components/ui";
import { CameraIcon, CloseIcon } from "@/components/Icons";
import { getBrowserClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import type { FamilySticker } from "@/lib/types";
import { createFamilySticker } from "./actions";

const OUT = 512; // saved sticker size
const PREVIEW = 260;

/** Draws the round photo sticker (white border, optional words) onto a canvas. */
function draw(
  canvas: HTMLCanvasElement,
  img: ImageBitmap,
  size: number,
  zoom: number,
  offset: { x: number; y: number },
  words: string,
) {
  const ctx = canvas.getContext("2d")!;
  canvas.width = size;
  canvas.height = size;
  ctx.clearRect(0, 0, size, size);
  const k = size / OUT;
  const c = size / 2;
  const R = 236 * k; // outer white ring
  const r = 220 * k; // photo
  const cy = words ? c - 18 * k : c;

  ctx.save();
  ctx.shadowColor = "rgba(67,20,7,0.25)";
  ctx.shadowBlur = 12 * k;
  ctx.shadowOffsetY = 4 * k;
  ctx.beginPath();
  ctx.arc(c, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(c, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const base = Math.max((2 * r) / img.width, (2 * r) / img.height) * zoom;
  const w = img.width * base;
  const h = img.height * base;
  ctx.drawImage(img, c - w / 2 + offset.x * k, cy - h / 2 + offset.y * k, w, h);
  ctx.restore();

  if (words) {
    ctx.font = `600 ${54 * k}px Fredoka, sans-serif`;
    const tw = Math.min(ctx.measureText(words).width, 420 * k);
    const pw = tw + 64 * k;
    const ph = 84 * k;
    const px = c - pw / 2;
    const py = size - ph - 14 * k;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, ph / 2);
    ctx.fillStyle = "#C2410C";
    ctx.fill();
    ctx.lineWidth = 10 * k;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(words, c, py + ph / 2 + 3 * k, 420 * k);
  }
}

export function StickerMaker({
  familyId,
  onDone,
  onClose,
}: {
  familyId: string;
  onDone: (s: FamilySticker) => void;
  onClose: () => void;
}) {
  const t = useT();
  const s = t.stickers;
  const preview = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<ImageBitmap | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    if (img && preview.current) draw(preview.current, img, PREVIEW, zoom, offset, words.trim());
  }, [img, zoom, offset, words]);

  async function pick(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setError(null);
    try {
      await document.fonts.ready;
      setImg(await createImageBitmap(f));
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    } catch {
      setError(s.failed);
    }
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    const scale = OUT / PREVIEW;
    setOffset({ x: drag.current.ox + (e.clientX - drag.current.x) * scale, y: drag.current.oy + (e.clientY - drag.current.y) * scale });
  }

  async function save() {
    if (!img) return;
    setBusy(true);
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      draw(canvas, img, OUT, zoom, offset, words.trim());
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
      if (!blob) throw new Error("png");
      const path = `${familyId}/stickers/${crypto.randomUUID()}.png`;
      const { error: upErr } = await getBrowserClient().storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: "image/png" });
      if (upErr) throw upErr;
      const made = await createFamilySticker({ path, label: words });
      if (!made) throw new Error("save");
      onDone(made);
    } catch {
      setError(s.failed);
      setBusy(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={s.makeTitle} className="fixed inset-0 z-40 flex items-end justify-center bg-lid/50 sm:items-center">
      <div className="flex max-h-[92dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-cream p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-[28px]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[22px] font-semibold">{s.makeTitle}</h2>
          <button type="button" onClick={onClose} aria-label={s.cancel} className="flex h-11 w-11 items-center justify-center rounded-full">
            <CloseIcon />
          </button>
        </div>

        <input ref={fileRef} type="file" accept="image/*" className="sr-only" id="sticker-photo" onChange={(e) => pick(e.target.files)} />

        {img ? (
          <>
            <canvas
              ref={preview}
              width={PREVIEW}
              height={PREVIEW}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              className="mx-auto touch-none rounded-3xl bg-[repeating-conic-gradient(#F3D9C6_0_25%,#FFF6EE_0_50%)] [background-size:20px_20px]"
              style={{ width: PREVIEW, height: PREVIEW, cursor: "grab" }}
            />
            <p className="text-center text-[14px] text-muted">{s.dragHint}</p>
            <label className="flex items-center gap-3 font-extrabold">
              {s.zoom}
              <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[#C2410C]" />
            </label>
            <div>
              <label htmlFor="sticker-words" className={labelCls}>
                {s.labelLabel}
              </label>
              <input id="sticker-words" value={words} onChange={(e) => setWords(e.target.value.slice(0, 20))} maxLength={20} placeholder={s.labelPh} className={field} />
            </div>
            {error && (
              <p role="alert" className="font-bold text-ember">
                {error}
              </p>
            )}
            <button type="button" onClick={save} disabled={busy} className={`${btnPrimary} disabled:opacity-60`}>
              {busy ? s.saving : s.save}
            </button>
            <label htmlFor="sticker-photo" className={`${btnSecondary} cursor-pointer`}>
              {s.pickAnother}
            </label>
          </>
        ) : (
          <>
            <p className="text-muted">{s.emptyFamily}</p>
            {error && (
              <p role="alert" className="font-bold text-ember">
                {error}
              </p>
            )}
            <label htmlFor="sticker-photo" className={`${btnPrimary} cursor-pointer`}>
              <CameraIcon size={22} /> {s.pick}
            </label>
          </>
        )}
      </div>
    </div>
  );
}
