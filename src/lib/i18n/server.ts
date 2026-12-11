import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, dict, isLang, langFromAcceptLanguage, type Lang } from "./index";

/** The person's language: their choice if they made one, otherwise their phone's language. */
export const getLang = cache(async (): Promise<Lang> => {
  const chosen = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(chosen)) return chosen;
  return langFromAcceptLanguage((await headers()).get("accept-language"));
});

export const getT = cache(async () => dict(await getLang()));
