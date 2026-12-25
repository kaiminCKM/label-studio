import { useCallback } from "react";
import { getLocale, setLocale, type Locale } from "@humansignal/core";
import { useAuth } from "@humansignal/core/providers/AuthProvider";
import { useAPI } from "../../providers/ApiProvider";

export const useSelectLanguage = () => {
  const { user } = useAuth();
  const { callApi } = useAPI();

  return useCallback(
    (nextLocale: Locale) => {
      const currentLocale = getLocale();
      setLocale(nextLocale);
      if (currentLocale === nextLocale || !user?.id) return;
      void callApi("updatePreferences", {
        suppressError: true,
        suppressUnauthorizedRedirect: true,
        body: { locale: nextLocale },
      }).catch(() => {});
    },
    [callApi, user?.id],
  );
};
