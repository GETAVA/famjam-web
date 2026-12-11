// The FamJam sticker pack: the jar as a little character. Words come from the
// viewer's language (en.ts / es.ts → stickers.text), so the same sticker reads
// "Love you!" or "¡Te quiero!" depending on who's looking.

export const STICKER_IDS = [
  "love_you",
  "miss_you",
  "happy_bday",
  "good_morning",
  "good_night",
  "lol",
  "proud",
  "thanks",
  "congrats",
  "hugs",
  "yum",
  "omw",
  "blessings",
] as const;
export type StickerId = (typeof STICKER_IDS)[number];

export const isStickerId = (v: string): v is StickerId => (STICKER_IDS as readonly string[]).includes(v);

type Eyes = "dot" | "heart" | "happy" | "sleepy" | "sad" | "wink" | "wow";
type Mouth = "smile" | "laugh" | "frown" | "o" | "tongue" | "small";
type Deco = "hearts" | "hat" | "confetti" | "sun" | "moon" | "joy" | "star" | "heldHeart" | "hugs" | "motion" | "halo" | "sparkle";

const LOOKS: Record<StickerId, { eyes: Eyes; mouth: Mouth; deco: Deco[]; tilt?: number }> = {
  love_you: { eyes: "heart", mouth: "smile", deco: ["hearts"] },
  miss_you: { eyes: "sad", mouth: "frown", deco: [] },
  happy_bday: { eyes: "happy", mouth: "laugh", deco: ["hat", "confetti"] },
  good_morning: { eyes: "dot", mouth: "smile", deco: ["sun"] },
  good_night: { eyes: "sleepy", mouth: "o", deco: ["moon"] },
  lol: { eyes: "happy", mouth: "laugh", deco: ["joy"], tilt: -6 },
  proud: { eyes: "wink", mouth: "smile", deco: ["star"] },
  thanks: { eyes: "happy", mouth: "smile", deco: ["heldHeart"] },
  congrats: { eyes: "wow", mouth: "laugh", deco: ["confetti", "sparkle"] },
  hugs: { eyes: "happy", mouth: "smile", deco: ["hugs"] },
  yum: { eyes: "happy", mouth: "tongue", deco: ["sparkle"] },
  omw: { eyes: "dot", mouth: "smile", deco: ["motion"], tilt: 8 },
  blessings: { eyes: "sleepy", mouth: "small", deco: ["halo", "sparkle"] },
};

const INK = "#431407";
const RED = "#E0342B";
const GOLD = "#FFC83D";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const heart = (x: number, y: number, s: number, fill: string, stroke = "#FFFFFF", sw = 3) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-8 0 -9.5 -4.5 -7 -7.5 C-5 -10 -1.5 -9.5 0 -6.5 C1.5 -9.5 5 -10 7 -7.5 C9.5 -4.5 8 0 0 6 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw / s}" stroke-linejoin="round"/>`;

const sparkle = (x: number, y: number, r: number, fill = GOLD) =>
  `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z" fill="${fill}" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>`;

function eyes(kind: Eyes) {
  const L = 80;
  const R = 120;
  const Y = 102;
  const dot = (x: number) =>
    `<ellipse cx="${x}" cy="${Y}" rx="6.5" ry="8.5" fill="${INK}"/><circle cx="${x + 2.2}" cy="${Y - 3}" r="2.3" fill="#FFFFFF"/>`;
  const arcUp = (x: number) => `<path d="M${x - 9} ${Y + 3} Q${x} ${Y - 9} ${x + 9} ${Y + 3}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  const arcDown = (x: number) => `<path d="M${x - 9} ${Y - 1} Q${x} ${Y + 8} ${x + 9} ${Y - 1}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  switch (kind) {
    case "dot":
      return dot(L) + dot(R);
    case "heart":
      return heart(L, Y, 1.45, "#FFFFFF", INK, 2.5) + heart(R, Y, 1.45, "#FFFFFF", INK, 2.5);
    case "happy":
      return arcUp(L) + arcUp(R);
    case "sleepy":
      return arcDown(L) + arcDown(R);
    case "sad":
      return (
        dot(L) +
        dot(R) +
        `<path d="M${L - 10} ${Y - 14} L${L + 6} ${Y - 18}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
        `<path d="M${R + 10} ${Y - 14} L${R - 6} ${Y - 18}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
        `<path d="M${R + 3} ${Y + 10} q-5 9 0 12 q5 -3 0 -12 Z" fill="#7FC8F8" stroke="#FFFFFF" stroke-width="1.5"/>`
      );
    case "wink":
      return dot(L) + arcUp(R);
    case "wow":
      return [L, R]
        .map((x) => `<circle cx="${x}" cy="${Y}" r="9" fill="${INK}"/><circle cx="${x + 3}" cy="${Y - 3.5}" r="3" fill="#FFFFFF"/>`)
        .join("");
  }
}

function mouth(kind: Mouth) {
  switch (kind) {
    case "smile":
      return `<path d="M88 118 Q100 131 112 118" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
    case "small":
      return `<path d="M92 120 Q100 127 108 120" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    case "laugh":
      return `<path d="M84 115 Q100 141 116 115 Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M92 128 Q100 123 108 128 Q100 136 92 128 Z" fill="#FF7A8A"/>`;
    case "frown":
      return `<path d="M90 127 Q100 118 110 127" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
    case "o":
      return `<ellipse cx="100" cy="123" rx="5" ry="6" fill="${INK}"/>`;
    case "tongue":
      return `<path d="M86 117 Q100 131 114 117" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M101 123 q1 12 9 10 q6 -2 3 -12 Z" fill="#FF7A8A" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
}

function deco(kind: Deco): { back?: string; front?: string } {
  switch (kind) {
    case "hearts":
      return { front: heart(28, 46, 1.6, RED) + heart(172, 38, 1.9, RED) + heart(180, 84, 1.2, RED) };
    case "hat":
      return {
        front:
          `<path d="M80 40 L100 2 L120 40 Z" fill="#1E5A7A" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>` +
          `<path d="M88 26 L112 26 M84 34 L116 34 M93 16 L107 16" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>` +
          `<circle cx="100" cy="4" r="6" fill="${GOLD}" stroke="#FFFFFF" stroke-width="2.5"/>`,
      };
    case "confetti":
      return {
        back: [
          [22, 30, "#1E5A7A", 0],
          [178, 22, "#3F6B3F", 30],
          [30, 78, GOLD, -20],
          [176, 70, "#B4235A", 15],
          [12, 120, "#F2640F", 40],
          [188, 118, GOLD, -35],
          [150, 10, "#B4235A", 10],
          [48, 10, GOLD, 25],
        ]
          .map(([x, y, c, r]) => `<rect x="${(x as number) - 5}" y="${(y as number) - 3}" width="10" height="6" rx="2" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`)
          .join(""),
      };
    case "sun":
      return {
        back:
          Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return `<line x1="${168 + Math.cos(a) * 21}" y1="${30 + Math.sin(a) * 21}" x2="${168 + Math.cos(a) * 29}" y2="${30 + Math.sin(a) * 29}" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/>`;
          }).join("") + `<circle cx="168" cy="30" r="16" fill="${GOLD}" stroke="#FFFFFF" stroke-width="3"/>`,
      };
    case "moon":
      return {
        back:
          `<path d="M40 10 A20 20 0 1 0 54 44 A15 15 0 1 1 40 10 Z" fill="${GOLD}" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>` +
          `<text x="152" y="44" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" fill="${INK}" stroke="#FFFFFF" stroke-width="4" paint-order="stroke">z</text>` +
          `<text x="168" y="26" font-family="Fredoka, sans-serif" font-weight="700" font-size="16" fill="${INK}" stroke="#FFFFFF" stroke-width="4" paint-order="stroke">z</text>`,
      };
    case "joy":
      return {
        front: [64, 136]
          .map((x, i) => `<path d="M${x} ${106} q${i ? 7 : -7} 9 ${i ? 2 : -2} 14 q${i ? -6 : 6} -2 ${i ? -2 : 2} -14 Z" fill="#7FC8F8" stroke="#FFFFFF" stroke-width="2"/>`)
          .join(""),
      };
    case "star":
      return {
        back:
          `<path transform="translate(168 32)" d="M0 -20 L5.9 -8.1 L19 -6.2 L9.5 3.1 L11.8 16.2 L0 10 L-11.8 16.2 L-9.5 3.1 L-19 -6.2 L-5.9 -8.1 Z" fill="${GOLD}" stroke="#FFFFFF" stroke-width="3.5" stroke-linejoin="round"/>` +
          sparkle(30, 44, 9) +
          sparkle(186, 78, 6),
      };
    case "heldHeart":
      return { front: heart(100, 146, 2.6, RED) };
    case "hugs":
      return {
        front:
          `<path d="M42 116 Q60 150 92 146" fill="none" stroke="#C2410C" stroke-width="11" stroke-linecap="round"/>` +
          `<path d="M158 116 Q140 150 108 146" fill="none" stroke="#C2410C" stroke-width="11" stroke-linecap="round"/>` +
          heart(100, 144, 2.2, RED),
      };
    case "motion":
      return {
        back: [88, 104, 120]
          .map((y, i) => `<line x1="${6 + i * 4}" y1="${y}" x2="${28 + i * 2}" y2="${y}" stroke="#C2410C" stroke-width="5" stroke-linecap="round"/>`)
          .join(""),
      };
    case "halo":
      return { back: `<ellipse cx="100" cy="22" rx="32" ry="9" fill="none" stroke="${GOLD}" stroke-width="7"/><ellipse cx="100" cy="22" rx="32" ry="9" fill="none" stroke="#FFFFFF" stroke-width="2" opacity=".7"/>` };
    case "sparkle":
      return { back: sparkle(30, 40, 10) + sparkle(174, 34, 8) + sparkle(182, 92, 5) };
  }
}

/** The sticker as SVG markup, 200×200. */
export function stickerSvg(id: StickerId, caption: string): string {
  const look = LOOKS[id];
  const decos = look.deco.map(deco);
  const len = [...caption].length || 1;
  const fs = Math.min(25, Math.floor(158 / (len * 0.53)));
  const jar = (fill: boolean) =>
    fill
      ? `<rect x="56" y="36" width="88" height="26" rx="10" fill="#7C2D12"/>` +
        `<rect x="66" y="58" width="68" height="10" fill="#7C2D12"/>` +
        `<rect x="38" y="64" width="124" height="96" rx="38" fill="#F2640F"/>` +
        `<rect x="51" y="78" width="8" height="26" rx="4" fill="#FFFFFF" opacity=".35"/>` +
        `<circle cx="64" cy="118" r="8" fill="#FF9E7A" opacity=".85"/><circle cx="136" cy="118" r="8" fill="#FF9E7A" opacity=".85"/>`
      : `<g fill="#FFFFFF" stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round">` +
        `<rect x="56" y="36" width="88" height="26" rx="10"/><rect x="66" y="58" width="68" height="10"/><rect x="38" y="64" width="124" height="96" rx="38"/></g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">` +
    `<defs><filter id="sh" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#431407" flood-opacity=".22"/></filter></defs>` +
    `<g filter="url(#sh)">` +
    decos.map((d) => d.back ?? "").join("") +
    `<g transform="rotate(${look.tilt ?? 0} 100 110)">` +
    jar(false) +
    jar(true) +
    eyes(look.eyes) +
    mouth(look.mouth) +
    decos.map((d) => d.front ?? "").join("") +
    `</g>` +
    `<rect x="16" y="154" width="168" height="40" rx="20" fill="#C2410C" stroke="#FFFFFF" stroke-width="6"/>` +
    `<text x="100" y="${174 + fs * 0.36}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="${fs}" fill="#FFFFFF">${esc(caption)}</text>` +
    `</g></svg>`
  );
}
