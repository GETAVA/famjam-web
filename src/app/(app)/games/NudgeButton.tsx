"use client";

import { useState } from "react";
import { useT } from "@/components/LangProvider";
import { nudgeFamily } from "../notify-actions";

/** "Let's play!" — sends the family a notification about this week's challenge (once a day). */
export function NudgeButton() {
  const t = useT();
  const [state, setState] = useState<"idle" | "busy" | "done" | "limited" | "failed">("idle");
  async function go() {
    setState("busy");
    const res = await nudgeFamily();
    setState(res.ok ? "done" : res.limited ? "limited" : "failed");
  }
  if (state === "done" || state === "limited") {
    return <p className="rounded-2xl bg-white/15 px-4 py-3 font-bold">{state === "done" ? t.games.nudged : t.games.nudgeLimit}</p>;
  }
  return (
    <button
      type="button"
      onClick={go}
      disabled={state === "busy"}
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-white/70 px-5 text-[17px] font-extrabold text-white disabled:opacity-60"
    >
      {state === "busy" ? t.games.nudging : t.games.nudge}
    </button>
  );
}
