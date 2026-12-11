import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, dict, isLang, langFromAcceptLanguage, withKind, type Lang } from "./index";
import { getActiveFamily } from "../family";

/** The person's language: their choice if they made one, otherwise their phone's language. */
export const getLang = cache(async (): Promise<Lang> => {
  const chosen = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(chosen)) return chosen;
  return langFromAcceptLanguage((await headers()).get("accept-language"));
});

/** Text in the person's language, worded for the family or group they're looking at. */
export const getT = cache(async () => withKind(dict(await getLang()), (await getActiveFamily())?.family.kind));

/** Text in the person's language, ignoring which space they're in. */
export const getBaseT = cache(async () => dict(await getLang()));
