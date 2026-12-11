"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveAboutYou, type AboutState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { btnPrimary } from "@/components/ui";
import { AGE_RANGES, FAMILY_ROLES, GENDERS, REFERRAL_SOURCES } from "@/lib/demographics";
import { useT } from "@/components/LangProvider";

type Option = { readonly value: string; readonly label: string };

function Choice({ name, legend, options, wide }: { name: string; legend: string; options: readonly Option[]; wide?: boolean }) {
  const t = useT();
  const labels = (t.aboutYou.options as Record<string, Record<string, string>>)[name];
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 font-display text-[20px] font-semibold">{legend}</legend>
      <div className={wide ? "flex flex-col gap-2" : "grid grid-cols-2 gap-2"}>
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input type="radio" name={name} value={o.value} required className="peer sr-only" />
            <span className="flex min-h-13 items-center justify-center rounded-2xl border-[1.5px] border-line bg-white px-3 text-center text-[17px] font-bold text-lid peer-checked:border-ember peer-checked:bg-ember peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember">
              {labels?.[o.value] ?? o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AboutYouForm({ next }: { next: string }) {
  const t = useT();
  const [state, action] = useActionState<AboutState, FormData>(saveAboutYou, {});
  const tzRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (tzRef.current) tzRef.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  }, []);

  return (
    <form action={action} className="flex flex-col gap-8">
      <input type="hidden" name="next" value={next} />
      <input ref={tzRef} type="hidden" name="timezone" defaultValue="" />
      <Choice name="family_role" legend={t.aboutYou.role} options={FAMILY_ROLES} />
      <Choice name="age_range" legend={t.aboutYou.age} options={AGE_RANGES} />
      <Choice name="gender" legend={t.aboutYou.gender} options={GENDERS} />
      <Choice name="referral_source" legend={t.aboutYou.heard} options={REFERRAL_SOURCES} wide />
      {state.error && (
        <p role="alert" className="font-bold text-ember">
          {state.error}
        </p>
      )}
      <SubmitButton className={btnPrimary} pendingText={t.aboutYou.saving}>
        {t.aboutYou.continue}
      </SubmitButton>
    </form>
  );
}
