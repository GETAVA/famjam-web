"use client";

import { useActionState } from "react";
import { createFamily, type FormState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, field, label } from "@/components/ui";
import { useT } from "@/components/LangProvider";

export function CreateFamilyForm({ suggestedName }: { suggestedName: string }) {
  const [state, action] = useActionState<FormState, FormData>(createFamily, {});
  const t = useT();
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label htmlFor="familyName" className={label}>
          {t.welcome.familyName}
        </label>
        <input id="familyName" name="familyName" required maxLength={80} placeholder={t.welcome.familyNamePh} className={field} />
      </div>
      <div>
        <label htmlFor="displayName" className={label}>
          {t.welcome.yourName}
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          maxLength={60}
          defaultValue={suggestedName}
          autoComplete="given-name"
          placeholder={t.welcome.yourNamePh}
          className={field}
        />
      </div>
      <div>
        <label htmlFor="relationship" className={label}>
          {t.welcome.whoInFamily} <span className="font-semibold text-muted">{t.common.optional}</span>
        </label>
        <input id="relationship" name="relationship" maxLength={40} placeholder={t.welcome.whoPh} className={field} />
      </div>
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.welcome.creating}>
        {t.welcome.create}
      </SubmitButton>
    </form>
  );
}
