import { atom } from "jotai";

export const THEME_PREFERENCE_KEY = "preferred-color-scheme";
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";
export const THEME_PREFERENCES = ["Light", "Dark", "Auto"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type AppliedTheme = Exclude<ThemePreference, "Auto">;
export type ApiThemePreference = "light" | "dark" | "system";

const API_THEME_BY_PREFERENCE: Record<ThemePreference, ApiThemePreference> = {
  Light: "light",
  Dark: "dark",
  Auto: "system",
};

const PREFERENCE_BY_API_THEME: Record<ApiThemePreference, ThemePreference> = {
  light: "Light",
  dark: "Dark",
  system: "Auto",
};

export const isThemePreference = (value: unknown): value is ThemePreference =>
  typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value);

export const systemPrefersDark = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(DARK_SCHEME_QUERY).matches;

export const getStoredThemePreference = (): ThemePreference => {
  if (typeof window === "undefined") return "Light";
  try {
    const stored = window.localStorage.getItem(THEME_PREFERENCE_KEY);
    if (isThemePreference(stored)) return stored;
  } catch {
    // storage may be blocked or unavailable
  }
  return "Light";
};

export const writeStoredThemePreference = (preference: ThemePreference) => {
  try {
    window.localStorage.setItem(THEME_PREFERENCE_KEY, preference);
  } catch {
    // storage may be blocked or unavailable
  }
};

export const resolveAppliedTheme = (
  preference: ThemePreference,
  systemIsDark: boolean = systemPrefersDark(),
): AppliedTheme => {
  if (preference === "Auto") return systemIsDark ? "Dark" : "Light";
  return preference;
};

export const applyThemeToDocument = (applied: AppliedTheme) => {
  document.documentElement.setAttribute("data-color-scheme", applied.toLowerCase());
};

export const toApiThemePreference = (preference: ThemePreference): ApiThemePreference =>
  API_THEME_BY_PREFERENCE[preference];

export const fromApiThemePreference = (value: unknown): ThemePreference | null => {
  if (typeof value !== "string") return null;
  return PREFERENCE_BY_API_THEME[value as ApiThemePreference] ?? null;
};

export const themePreferenceAtom = atom<ThemePreference>(getStoredThemePreference());
