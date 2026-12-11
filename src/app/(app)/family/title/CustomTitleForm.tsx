"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { field } from "@/components/ui";
import { useT } from "@/components/LangProvider";
import { addCustomTitleAction, type TitleState } from "./actions";

export function CustomTitleForm({ memberId }: { memberId: string }) {
  const t = useT();
  const [state, action] = useActionState<TitleState, FormData>(addCustomTitleAction, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="memberId" value={memberId} />
      <label htmlFor="label" className="text-[15px] font-extrabold">
        {t.titlePicker.makeUp}
      </label>
      <div className="flex gap-2">
        <input id="label" name="label" required maxLength={30} placeholder={t.titlePicker.makeUpPh} className={`${field} flex-1`} />
        <SubmitButton className="min-h-12 shrink-0 rounded-2xl bg-ember px-5 font-extrabold text-white" pendingText="…">
          {t.titlePicker.add}
        </SubmitButton>
      </div>
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {t.titlePicker.failed}
        </p>
      )}
    </form>
  );
}
