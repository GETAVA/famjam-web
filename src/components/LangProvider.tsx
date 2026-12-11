"use client";

import { createContext, useContext } from "react";
import { dict, withKind, type Lang } from "@/lib/i18n";

type Ctx = { lang: Lang; kind: "family" | "friends" };
const LangContext = createContext<Ctx>({ lang: "en", kind: "family" });

export function LangProvider({ lang, kind = "family", children }: { lang: Lang; kind?: "family" | "friends"; children: React.ReactNode }) {
  return <LangContext.Provider value={{ lang, kind }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext).lang;
export const useKind = () => useContext(LangContext).kind;
/** Text in the person's language, worded for the family or group they're looking at. */
export const useT = () => {
  const { lang, kind } = useContext(LangContext);
  return withKind(dict(lang), kind);
};
/** Text in the person's language, ignoring which space they're in. */
export const useBaseT = () => dict(useContext(LangContext).lang);
