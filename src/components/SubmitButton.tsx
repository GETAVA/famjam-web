"use client";

import { useFormStatus } from "react-dom";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string };

/** A form submit button that shows it's working (and can't be double-tapped). */
export function SubmitButton({ children, pendingText, className = "", disabled, ...rest }: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      {...rest}
      disabled={pending || disabled}
      aria-busy={pending}
      className={`${className} disabled:opacity-60`}
    >
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
