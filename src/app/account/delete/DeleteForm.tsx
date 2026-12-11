"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, btnSecondary, field, label } from "@/components/ui";
import { useT } from "@/components/LangProvider";
import { deleteAccountAction, type DeleteState } from "./actions";

export function DeleteForm() {
  const t = useT();
  const [state, action] = useActionState<DeleteState, FormData>(deleteAccountAction, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <label htmlFor="confirm" className={label}>
          {t.account.typeToConfirm(t.account.word)}
        </label>
        <input id="confirm" name="confirm" required autoComplete="off" autoCapitalize="characters" className={field} />
      </div>
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.account.deleting}>
        {t.account.deleteBtn}
      </SubmitButton>
      <Link href="/family" className={btnSecondary}>
        {t.account.cancel}
      </Link>
    </form>
  );
}
