// The icon choices for people who'd rather not use a photo.
export const AVATAR_ICONS = ["sun", "star", "heart", "flower", "leaf", "paw", "music", "book", "coffee", "fish", "moon", "home"] as const;
export type AvatarIconName = (typeof AVATAR_ICONS)[number];

export const AVATAR_COLORS = ["#C2410C", "#1E5A7A", "#7C3A6B", "#3F6B3F", "#A3521A", "#5A4FA0", "#B4235A", "#2F6F76"];

const LABELS: Record<AvatarIconName, string> = {
  sun: "Sun", star: "Star", heart: "Heart", flower: "Flower", leaf: "Leaf", paw: "Paw print",
  music: "Music note", book: "Book", coffee: "Coffee cup", fish: "Fish", moon: "Moon", home: "House",
};
export const iconLabel = (n: AvatarIconName) => LABELS[n];

export function AvatarGlyph({ name, size }: { name: string; size: number }) {
  const p = {
    width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
  };
  switch (name) {
    case "sun":
      return <svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
    case "star":
      return <svg {...p}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg>;
    case "heart":
      return <svg {...p}><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" /></svg>;
    case "flower":
      return <svg {...p}><circle cx="12" cy="12" r="2.5" /><circle cx="12" cy="6" r="3" /><circle cx="12" cy="18" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="12" r="3" /></svg>;
    case "leaf":
      return <svg {...p}><path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15" /><path d="M5 19l8-8" /></svg>;
    case "paw":
      return <svg {...p}><circle cx="7" cy="10" r="1.8" /><circle cx="10.5" cy="6.5" r="1.8" /><circle cx="14.5" cy="6.5" r="1.8" /><circle cx="18" cy="10" r="1.8" /><path d="M12 12c-3 0-5.5 3.5-5.5 5.5 0 1.8 1.6 2.5 3 2l2.5-.8 2.5.8c1.4.5 3-.2 3-2 0-2-2.5-5.5-5.5-5.5z" /></svg>;
    case "music":
      return <svg {...p}><path d="M9 18V5l10-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="16" cy="16" r="3" /></svg>;
    case "book":
      return <svg {...p}><path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z" /><path d="M20 4h-4a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h5z" /></svg>;
    case "coffee":
      return <svg {...p}><path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" /><path d="M16 10h2a2 2 0 0 1 0 4h-2" /><path d="M8 3v2M12 3v2" /></svg>;
    case "fish":
      return <svg {...p}><path d="M3 12c3-5 9-6 14-2l4-3v10l-4-3c-5 4-11 3-14-2z" /><circle cx="8" cy="11" r="0.8" fill="currentColor" /></svg>;
    case "moon":
      return <svg {...p}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>;
    case "home":
      return <svg {...p}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>;
    default:
      return null;
  }
}
