"use client";

import { useActionState } from "react";
import { createFamily, type FormState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, field, label } from "@/components/ui";

export function CreateFamilyForm({ suggestedName }: { suggestedName: string }) {
  const [state, action] = useActionState<FormState, FormData>(createFamily, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label htmlFor="familyName" className={label}>
          Family name
        </label>
        <input id="familyName" name="familyName" required maxLength={80} placeholder="The Carter Family" className={field} />
      </div>
      <div>
        <label htmlFor="displayName" className={label}>
          Your name
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          maxLength={60}
          defaultValue={suggestedName}
          autoComplete="given-name"
          placeholder="Jess"
          className={field}
        />
      </div>
      <div>
        <label htmlFor="relationship" className={label}>
          Who are you in the family? <span className="font-semibold text-muted">(optional)</span>
        </label>
        <input id="relationship" name="relationship" maxLength={40} placeholder="Mom" className={field} />
      </div>
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText="Creating…">
        Create our family space
      </SubmitButton>
    </form>
  );
}
