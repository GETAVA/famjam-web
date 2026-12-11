"use client";

import { setLanguage } from "@/app/lang-actions";
import { useLang, useT } from "./LangProvider";

/** A small "Español" / "English" switch for the top of public pages. */
export function LanguageToggle({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <form action={setLanguage} className={className}>
      <input type="hidden" name="lang" value={t.lang_toggle.otherLang} />
      <button
        type="submit"
        lang={t.lang_toggle.otherLang}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-line bg-white px-4 text-[15px] font-extrabold text-lid"
      >
        <GlobeIcon />
        {t.lang_toggle.other}
      </button>
    </form>
  );
}

/** Two buttons, English and Español, for the Family tab. */
export function LanguagePicker() {
  const lang = useLang();
  const t = useT();
  return (
    <div className="flex gap-2" role="group" aria-label={t.lang_toggle.label}>
      {(["en", "es"] as const).map((l) => (
        <form key={l} action={setLanguage} className="flex-1">
          <input type="hidden" name="lang" value={l} />
          <button
            type="submit"
            lang={l}
            aria-pressed={lang === l}
            className={`flex min-h-12 w-full items-center justify-center rounded-2xl text-[17px] font-extrabold ${
              lang === l ? "bg-ember text-white" : "border-[1.5px] border-line bg-white text-lid"
            }`}
          >
            {l === "en" ? t.lang_toggle.english : t.lang_toggle.spanish}
          </button>
        </form>
      ))}
    </div>
  );
}

function GlobeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" />
    </svg>
  );
}
