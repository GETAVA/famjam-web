import { initials } from "@/lib/format";
import { AvatarGlyph } from "./AvatarIcons";

type Props = {
  name: string;
  color: string;
  size?: number;
  dashed?: boolean;
  url?: string | null;
  icon?: string | null;
};

/** A person's photo, their chosen icon, or their initial — in that order. */
export function Avatar({ name, color, size = 44, dashed = false, url, icon }: Props) {
  const box = { width: size, height: size };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" aria-hidden="true" style={box} className="shrink-0 rounded-full bg-peach object-cover" />;
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-extrabold"
      style={{
        ...box,
        fontSize: Math.round(size * 0.4),
        background: dashed ? "#FFF6EE" : color,
        color: dashed ? "#7A4B35" : "#FFFFFF",
        border: dashed ? "2px dashed #E8A57E" : undefined,
      }}
    >
      {icon ? <AvatarGlyph name={icon} size={Math.round(size * 0.56)} /> : initials(name)}
    </span>
  );
}
