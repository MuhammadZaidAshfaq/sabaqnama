"use client";

import { createContext, useCallback, useContext } from "react";
import { translate, LANG_COOKIE } from "@/lib/i18n";

const LangContext = createContext("en");

export function I18nProvider({ lang, children }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** t("Dashboard") → the string in the interface language. */
export function useT() {
  const lang = useContext(LangContext);
  return useCallback((text, vars) => translate(lang, text, vars), [lang]);
}

export function useLang() {
  return useContext(LangContext);
}

/** Saves the choice for a year; the server reads it on the next render. */
export function saveLang(lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}
