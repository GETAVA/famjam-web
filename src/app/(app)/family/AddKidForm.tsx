"use client";

import { useActionState } from "react";
import { addKid, type FamilyFormState } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, btnSoft, field, label } from "@/components/ui";
import { useT } from "@/components/LangProvider";

export function AddKidForm() {
  const [state, action] = useActionState<FamilyFormState, FormData>(addKid, {});
  const t = useT();

  return (
    <details className="group">
      <summary className={`${btnSoft} list-none [&::-webkit-details-marker]:hidden`}>{t.family.addKid}</summary>
      <form action={action} className="mt-3 flex flex-col gap-3">
        <p className="text-[15px] text-muted">
          {t.family.kidsNoLogin}
        </p>
        <div>
          <label htmlFor="kidName" className={label}>
            {t.family.childName}
          </label>
          <input id="kidName" name="name" required maxLength={60} placeholder={t.family.childNamePh} className={field} />
        </div>
        <div>
          <label htmlFor="kidRel" className={label}>
            {t.family.kidLabel} <span className="font-semibold text-muted">{t.common.optional}</span>
          </label>
          <input id="kidRel" name="relationship" maxLength={40} placeholder={t.family.kidLabelPh} className={field} />
        </div>
        {state.error && (
          <p role="alert" className="font-bold text-ember">
            {state.error}
          </p>
        )}
        {state.ok && (
          <p role="status" className="font-bold text-online">
            {state.ok}
          </p>
        )}
        <SubmitButton className={btnPrimary} pendingText={t.family.adding}>
          {t.family.addKidBtn}
        </SubmitButton>
      </form>
    </details>
  );
}
