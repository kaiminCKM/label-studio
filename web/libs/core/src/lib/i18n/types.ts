export type Locale = "zh-CN" | "en-US";

export const LOCALES = ["zh-CN", "en-US"] as const satisfies readonly Locale[];

export interface TranslateParams {
  count?: number;
  [name: string]: string | number | undefined;
}

export type Dictionary = Record<string, string>;
