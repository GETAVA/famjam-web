"use client";

import { useActionState } from "react";
import { joinFamily, type JoinState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, field, label } from "@/components/ui";

export function JoinForm({ code, familyName, suggestedName }: { code: string; familyName: string; suggestedName: string }) {
  const [state, action] = useActionState<JoinState, FormData>(joinFamily, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="code" value={code} />
      <div>
        <label htmlFor="displayName" className={label}>
          Your name, the way your family says it
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          maxLength={60}
          defaultValue={suggestedName}
          placeholder="Grandma Linda"
          className={field}
        />
      </div>
      <div>
        <label htmlFor="relationship" className={label}>
          Who are you to them? <span className="font-semibold text-muted">(optional)</span>
        </label>
        <input id="relationship" name="relationship" maxLength={40} placeholder="Mike's mom" className={field} />
      </div>
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText="Joining…">
        Join {familyName}
      </SubmitButton>
    </form>
  );
}
