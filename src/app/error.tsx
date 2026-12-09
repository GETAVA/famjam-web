"use client";

import { btnPrimary } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-5">
      <h1 className="font-display text-[28px] font-semibold">Something went wrong</h1>
      <p className="text-muted">Please try again. If it keeps happening, close the app and open it again.</p>
      <button type="button" onClick={reset} className={btnPrimary}>
        Try again
      </button>
    </main>
  );
}
