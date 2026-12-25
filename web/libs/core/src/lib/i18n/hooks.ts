import { useCallback, useSyncExternalStore } from "react";
import { getLocale, subscribeLocale } from "./state";
import { t } from "./translate";
import type { TranslateParams } from "./types";

export const useLocale = () => useSyncExternalStore(subscribeLocale, getLocale, getLocale);

export const useT = () => {
  const locale = useLocale();
  return useCallback((key: string, params?: TranslateParams) => t(key, params), [locale]);
};
