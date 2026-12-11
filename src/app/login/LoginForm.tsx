"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, field, label } from "@/components/ui";
import { useT } from "@/components/LangProvider";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const t = useT();
  const [state, action] = useActionState<LoginState, FormData>(loginAction, {
    step: "email",
    error: linkError ? t.login.linkExpired : undefined,
  });

  if (state.step === "code") {
    return (
      <div className="flex flex-col gap-5">
        <div className="rounded-[22px] bg-peach p-5">
          <h2 className="font-display text-[22px] font-semibold">{t.login.checkEmail}</h2>
          <p className="mt-1">
            {t.login.sentTo} <b className="break-all">{state.email}</b>. {t.login.tapButton}
          </p>
        </div>

        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="intent" value="verify" />
          <input type="hidden" name="email" value={state.email ?? ""} />
          <label htmlFor="code" className={label}>
            {t.login.codeLabel}
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={12}
            placeholder="123456"
            className={`${field} text-center text-2xl tracking-[0.3em]`}
          />
          {state.error && (
            <p role="alert" className="font-bold text-ember">
              {state.error}
            </p>
          )}
          <SubmitButton className={btnPrimary} pendingText={t.login.checking}>
            {t.login.signInWithCode}
          </SubmitButton>
        </form>

        <form action={action}>
          <input type="hidden" name="intent" value="restart" />
          <button type="submit" className="min-h-11 font-bold text-ember underline underline-offset-4">
            {t.login.useDifferent}
          </button>
        </form>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="intent" value="send" />
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className={label}>
        {t.login.emailLabel}
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        defaultValue={state.email}
        placeholder={t.login.emailPh}
        className={field}
      />
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.login.sending}>
        {t.login.sendLink}
      </SubmitButton>
      <p className="text-[15px] text-muted">{t.login.noPassword}</p>
      <p className="text-[14px] text-muted">
        {t.login.agreeStart}{" "}
        <Link href="/terms" className="font-bold text-ember underline underline-offset-2">{t.common.termsOfUse}</Link> {t.login.and}{" "}
        <Link href="/privacy" className="font-bold text-ember underline underline-offset-2">{t.common.privacyPolicy}</Link>.
      </p>
    </form>
  );
}
