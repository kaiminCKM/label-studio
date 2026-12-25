import { LOCALES, type Locale } from "./types";

export const LOCALE_STORAGE_KEY = "preferred-language";
export const DEFAULT_LOCALE: Locale = "zh-CN";

const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

export const readStoredLocale = (): Locale => {
  try {
    const value = globalThis.localStorage?.getItem(LOCALE_STORAGE_KEY);
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
};

// A module-level store keeps locale state shared across React roots with distinct Jotai stores.
let currentLocale = readStoredLocale();
const listeners = new Set<(locale: Locale) => void>();

const updateDocumentLocale = (locale: Locale): void => {
  if (typeof document !== "undefined") document.documentElement.lang = locale;
};

updateDocumentLocale(currentLocale);

export const getLocale = (): Locale => currentLocale;

export const setLocale = (locale: Locale): void => {
  currentLocale = locale;
  try {
    globalThis.localStorage?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
  updateDocumentLocale(locale);
  listeners.forEach((listener) => listener(locale));
};

export const subscribeLocale = (listener: (locale: Locale) => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
