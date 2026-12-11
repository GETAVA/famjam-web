"use client";

import { useActionState } from "react";
import { joinFamily, type JoinState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, field, label } from "@/components/ui";
import { useBaseT } from "@/components/LangProvider";
import { withKind } from "@/lib/i18n";

export function JoinForm({ code, familyName, suggestedName, kind = "family" }: { code: string; familyName: string; suggestedName: string; kind?: "family" | "friends" }) {
  const [state, action] = useActionState<JoinState, FormData>(joinFamily, {});
  const t = withKind(useBaseT(), kind);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="code" value={code} />
      <div>
        <label htmlFor="displayName" className={label}>
          {t.join.nameLabel}
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          maxLength={60}
          defaultValue={suggestedName}
          placeholder={t.join.namePh}
          className={field}
        />
      </div>
      {kind === "family" && (
      <div>
        <label htmlFor="relationship" className={label}>
          {t.join.whoLabel} <span className="font-semibold text-muted">{t.common.optional}</span>
        </label>
        <input id="relationship" name="relationship" maxLength={40} placeholder={t.join.whoPh} className={field} />
      </div>
      )}
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.join.joining}>
        {t.join.joinName(familyName)}
      </SubmitButton>
    </form>
  );
}
