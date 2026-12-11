"use client";

import { useActionState } from "react";
import { createFamily, type FormState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, field, label } from "@/components/ui";
import { useBaseT } from "@/components/LangProvider";

export function CreateFamilyForm({ suggestedName, kind = "family" }: { suggestedName: string; kind?: "family" | "friends" }) {
  const [state, action] = useActionState<FormState, FormData>(createFamily, {});
  const t = useBaseT();
  const friends = kind === "friends";
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="kind" value={kind} />
      <div>
        <label htmlFor="familyName" className={label}>
          {friends ? t.welcome.groupName : t.welcome.familyName}
        </label>
        <input
          id="familyName"
          name="familyName"
          required
          maxLength={80}
          placeholder={friends ? t.welcome.groupNamePh : t.welcome.familyNamePh}
          className={field}
        />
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
      {!friends && (
      <div>
        <label htmlFor="relationship" className={label}>
          {t.welcome.whoInFamily} <span className="font-semibold text-muted">{t.common.optional}</span>
        </label>
        <input id="relationship" name="relationship" maxLength={40} placeholder={t.welcome.whoPh} className={field} />
      </div>
      )}
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.welcome.creating}>
        {friends ? t.welcome.createGroup : t.welcome.create}
      </SubmitButton>
    </form>
  );
}
