"use client";

import { useState } from "react";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { track } from "@/components/Tracker";

const W = 1080;
const H = 1350; // 4:5, fits Instagram, Facebook and phone screens

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draws an image to fill a box, cropping the middle (like CSS object-fit: cover). */
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

/** Builds the collage picture: title, up to 6 photos, FamJam jar at the bottom. */
async function makeCollage(urls: string[], title: string, subtitle: string): Promise<Blob> {
  await document.fonts.ready;
  const imgs = await Promise.all(urls.slice(0, 6).map(loadImage));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFF6EE";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#431407";
  ctx.font = "600 76px Fredoka, sans-serif";
  ctx.fillText(title, 60, 130);
  ctx.fillStyle = "#7A4B35";
  ctx.font = "700 34px Nunito, sans-serif";
  ctx.fillText(subtitle, 62, 184);

  const pad = 60;
  const gap = 14;
  const top = 230;
  const gridW = W - pad * 2;
  const gridH = H - top - 140;
  const n = imgs.length;
  // Simple layouts: one big photo, then smaller ones.
  const boxes: [number, number, number, number][] = [];
  if (n === 1) boxes.push([pad, top, gridW, gridH]);
  else if (n === 2) {
    const h = (gridH - gap) / 2;
    boxes.push([pad, top, gridW, h], [pad, top + h + gap, gridW, h]);
  } else {
    const bigH = Math.round(gridH * 0.6);
    const rows = n - 1 <= 2 ? 1 : 2;
    const perRow = Math.ceil((n - 1) / rows);
    const smallH = (gridH - bigH - gap * rows) / rows;
    boxes.push([pad, top, gridW, bigH]);
    let i = 1;
    for (let r = 0; r < rows; r++) {
      const count = Math.min(perRow, n - i);
      const w = (gridW - gap * (count - 1)) / count;
      for (let k = 0; k < count; k++, i++) boxes.push([pad + k * (w + gap), top + bigH + gap + r * (smallH + gap), w, smallH]);
    }
  }
  imgs.forEach((img, i) => cover(ctx, img, ...boxes[i]!, 28));

  // Footer: the jar mark + wordmark
  const fy = H - 92;
  ctx.save();
  ctx.translate(60, fy - 24);
  ctx.scale(0.75, 0.75);
  ctx.fillStyle = "#7C2D12";
  ctx.beginPath();
  ctx.roundRect(15, 5, 34, 11, 4);
  ctx.fill();
  ctx.fillRect(19, 15, 26, 5);
  ctx.fillStyle = "#F2640F";
  ctx.beginPath();
  ctx.roundRect(9, 18, 46, 42, 15);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.fill(new Path2D("M32 50 C22 43 17.5 37.5 21.5 32 C24.5 28 29.5 28.5 32 32.5 C34.5 28.5 39.5 28 42.5 32 C46.5 37.5 42 43 32 50 Z"));
  ctx.restore();
  ctx.font = "700 40px Fredoka, sans-serif";
  ctx.fillStyle = "#431407";
  ctx.fillText("Fam", 118, fy + 14);
  const famW = ctx.measureText("Fam").width;
  ctx.fillStyle = "#F2640F";
  ctx.fillText("Jam", 118 + famW, fy + 14);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/jpeg", 0.9));
}

export function CollageActions({
  urls,
  title,
  subtitle,
  fileName,
  familyId,
}: {
  urls: string[];
  title: string;
  subtitle: string;
  fileName: string;
  familyId: string;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function share() {
    setBusy(true);
    setNote(null);
    try {
      const blob = await makeCollage(urls, title, subtitle);
      const file = new File([blob], fileName, { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        setNote("Collage saved to your downloads.");
      }
    } catch (e) {
      // Closing the share sheet isn't an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        setNote("Couldn't make the collage right now. Please try again.");
      }
    }
    setBusy(false);
  }

  function orderPrint() {
    track("locked_feature_tapped", { feature: "print" }, familyId);
    setNote("Prints are coming soon. Thanks, we've noted that you'd like one!");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button type="button" onClick={share} disabled={busy || urls.length === 0} className={`${btnPrimary} flex-1 disabled:opacity-60`}>
          {busy ? "Making collage…" : "Share collage"}
        </button>
        <button type="button" onClick={orderPrint} className={`${btnSecondary} flex-1`}>
          Order a print
        </button>
      </div>
      {note && (
        <p role="status" className="text-[15px] font-bold text-muted">
          {note}
        </p>
      )}
    </div>
  );
}
