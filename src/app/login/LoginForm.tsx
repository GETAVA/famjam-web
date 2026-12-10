"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary, field, label } from "@/components/ui";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action] = useActionState<LoginState, FormData>(loginAction, {
    step: "email",
    error: linkError ? "That sign-in link has expired or was already used. Send yourself a new one." : undefined,
  });

  if (state.step === "code") {
    return (
      <div className="flex flex-col gap-5">
        <div className="rounded-[22px] bg-peach p-5">
          <h2 className="font-display text-[22px] font-semibold">Check your email</h2>
          <p className="mt-1">
            We sent a sign-in link to <b className="break-all">{state.email}</b>. Tap the orange button in that
            email and you&rsquo;re in.
          </p>
        </div>

        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="intent" value="verify" />
          <input type="hidden" name="email" value={state.email ?? ""} />
          <label htmlFor="code" className={label}>
            Reading email on another device? Type the code from the email:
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
          <SubmitButton className={btnPrimary} pendingText="Checking…">
            Sign in with code
          </SubmitButton>
        </form>

        <form action={action}>
          <input type="hidden" name="intent" value="restart" />
          <button type="submit" className="min-h-11 font-bold text-ember underline underline-offset-4">
            Use a different email or send a new link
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
        Your email address
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        defaultValue={state.email}
        placeholder="you@example.com"
        className={field}
      />
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText="Sending…">
        Email me a sign-in link
      </SubmitButton>
      <p className="text-[15px] text-muted">No password needed. We&rsquo;ll email you a link to tap.</p>
      <p className="text-[14px] text-muted">
        By continuing, you agree to FamJam&rsquo;s{" "}
        <Link href="/terms" className="font-bold text-ember underline underline-offset-2">Terms of Use</Link> and{" "}
        <Link href="/privacy" className="font-bold text-ember underline underline-offset-2">Privacy Policy</Link>.
      </p>
    </form>
  );
}
