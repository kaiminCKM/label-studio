import { useEffect, type ReactNode } from "react";
import { LOCALES, getLocale, setLocale, subscribeLocale, type Locale } from "@humansignal/core";
import { useSharedPreferences } from "./SharedPreferencesController";

const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && (LOCALES as readonly string[]).includes(value);

export const LanguageController = ({ children }: { children: ReactNode }) => {
  const loadPreferences = useSharedPreferences();

  useEffect(() => {
    const localeBeforeRequest = getLocale();
    let cancelled = false;
    let locallyChanged = false;
    const unsubscribe = subscribeLocale(() => {
      locallyChanged = true;
    });

    void loadPreferences().then((preferences) => {
      if (cancelled || locallyChanged || getLocale() !== localeBeforeRequest) return;
      if (isLocale(preferences?.locale)) setLocale(preferences.locale);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [loadPreferences]);

  return children;
};
