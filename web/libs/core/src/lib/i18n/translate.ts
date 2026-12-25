import { enUS } from "./locales/en-US";
import { zhCN, type MessageKey } from "./locales/zh-CN";
import { getLocale } from "./state";
import type { Dictionary, Locale, TranslateParams } from "./types";

const dictionaries: Record<Locale, Dictionary> = { "zh-CN": zhCN, "en-US": enUS };
const warnedMissingKeys = new Set<string>();

const isDevelopment = (): boolean => {
  try {
    if (typeof import.meta.env?.DEV === "boolean") return import.meta.env.DEV;
  } catch {
    return typeof process !== "undefined" && process.env?.NODE_ENV !== "production";
  }

  return typeof process !== "undefined" && process.env?.NODE_ENV !== "production";
};

const interpolate = (message: string, params: TranslateParams | undefined): string => {
  if (!params) return message;
  return message.replace(/{{\s*(\w+)\s*}}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
};

const lookup = (locale: Locale, key: string): string | undefined =>
  Object.hasOwn(dictionaries[locale], key) ? dictionaries[locale][key] : undefined;

export const t = (key: MessageKey | (string & {}), params?: TranslateParams): string => {
  const locale = getLocale();
  const alternateLocale: Locale = locale === "zh-CN" ? "en-US" : "zh-CN";
  const count = params?.count;
  const candidateKeys =
    count === undefined ? [key] : [`${key}_${new Intl.PluralRules(locale).select(count)}`, `${key}_other`, key];
  const message = candidateKeys.map((candidate) => lookup(locale, candidate)).find((value) => value !== undefined);
  const fallbackMessage =
    message ??
    candidateKeys.map((candidate) => lookup(alternateLocale, candidate)).find((value) => value !== undefined);

  if (fallbackMessage !== undefined) return interpolate(fallbackMessage, params);

  if (isDevelopment() && !warnedMissingKeys.has(key)) {
    warnedMissingKeys.add(key);
    console.warn(`[i18n] Missing translation: ${key}`);
  }

  return interpolate(key, params);
};
