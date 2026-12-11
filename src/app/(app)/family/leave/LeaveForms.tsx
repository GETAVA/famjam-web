"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { useT } from "@/components/LangProvider";
import { deleteFamilyAction, leaveAction, type LeaveState } from "./actions";

const choiceCard =
  "flex cursor-pointer flex-col gap-1 rounded-2xl border-2 border-line bg-white p-4 peer-checked:border-ember peer-checked:bg-peach peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember";

export function LeaveForm() {
  const t = useT();
  const [state, action] = useActionState<LeaveState, FormData>(leaveAction, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      {(["keep", "remove"] as const).map((c) => (
        <label key={c} className="block">
          <input type="radio" name="choice" value={c} defaultChecked={c === "keep"} className="peer sr-only" />
          <span className={choiceCard}>
            <b className="text-[17px]">{c === "keep" ? t.leave.keepTitle : t.leave.removeTitle}</b>
            <span className="text-[15px] text-muted">{c === "keep" ? t.leave.keepBody : t.leave.removeBody}</span>
          </span>
        </label>
      ))}
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.leave.leaving}>
        {t.leave.leaveBtn}
      </SubmitButton>
      <Link href="/family" className={btnSecondary}>
        {t.leave.cancel}
      </Link>
    </form>
  );
}

export function DeleteFamilyForm({ familyName }: { familyName: string }) {
  const t = useT();
  const [state, action] = useActionState<LeaveState, FormData>(deleteFamilyAction, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex items-start gap-3 rounded-2xl bg-white p-4">
        <input type="checkbox" name="understand" required className="mt-1 h-6 w-6 accent-[#C2410C]" />
        <span className="font-bold">{t.leave.understand}</span>
      </label>
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.leave.deletingFamily}>
        {t.leave.deleteFamily(familyName)}
      </SubmitButton>
      <Link href="/family" className={btnSecondary}>
        {t.leave.cancel}
      </Link>
    </form>
  );
}
