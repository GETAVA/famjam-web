import { titleText } from "@/lib/titles";

/** A member's fun title as a small pill, e.g. "📋 The Planner". Works on server and client. */
export function TitleBadge({ title, lang, className = "" }: { title: string | null | undefined; lang: "en" | "es"; className?: string }) {
  const t = titleText(title, lang);
  if (!t) return null;
  return (
    <span className={`inline-flex max-w-full items-center gap-1 truncate rounded-full bg-peach px-2 py-0.5 text-[12px] font-extrabold text-lid-soft ${className}`}>
      {t.emoji && <span aria-hidden="true">{t.emoji}</span>}
      <span className="truncate">{t.label}</span>
    </span>
  );
}
