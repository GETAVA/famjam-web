"use client";

import { useActionState } from "react";
import { addKid, type FamilyFormState } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, btnSoft, field, label } from "@/components/ui";

export function AddKidForm() {
  const [state, action] = useActionState<FamilyFormState, FormData>(addKid, {});

  return (
    <details className="group">
      <summary className={`${btnSoft} list-none [&::-webkit-details-marker]:hidden`}>+ Add a kid profile</summary>
      <form action={action} className="mt-3 flex flex-col gap-3">
        <p className="text-[15px] text-muted">
          Kids don&rsquo;t get their own login. You manage their profile so the family can see who&rsquo;s who.
        </p>
        <div>
          <label htmlFor="kidName" className={label}>
            Child&rsquo;s name
          </label>
          <input id="kidName" name="name" required maxLength={60} placeholder="Lily" className={field} />
        </div>
        <div>
          <label htmlFor="kidRel" className={label}>
            Label <span className="font-semibold text-muted">(optional)</span>
          </label>
          <input id="kidRel" name="relationship" maxLength={40} placeholder="Daughter, 5" className={field} />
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
        <SubmitButton className={btnPrimary} pendingText="Adding…">
          Add kid profile
        </SubmitButton>
      </form>
    </details>
  );
}
