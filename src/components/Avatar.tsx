import { initials } from "@/lib/format";

type Props = { name: string; color: string; size?: number; dashed?: boolean };

export function Avatar({ name, color, size = 44, dashed = false }: Props) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        background: dashed ? "#FFF6EE" : color,
        color: dashed ? "#7A4B35" : "#FFFFFF",
        border: dashed ? "2px dashed #E8A57E" : undefined,
      }}
    >
      {initials(name)}
    </span>
  );
}
