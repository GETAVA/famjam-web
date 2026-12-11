"use client";

import { btnPrimary } from "@/components/ui";
import { useT } from "@/components/LangProvider";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-5">
      <h1 className="font-display text-[28px] font-semibold">{t.errors.pageTitle}</h1>
      <p className="text-muted">{t.errors.pageBody}</p>
      <button type="button" onClick={reset} className={btnPrimary}>
        {t.common.tryAgain}
      </button>
    </main>
  );
}
