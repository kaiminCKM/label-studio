import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useAuth } from "@humansignal/core/providers/AuthProvider";
import { useAPI } from "../../providers/ApiProvider";

export interface UserPreferences {
  locale?: unknown;
  theme?: unknown;
}

const PreferencesContext = createContext<(() => Promise<UserPreferences | null>) | null>(null);

export const useSharedPreferences = () => {
  const loadPreferences = useContext(PreferencesContext);
  if (!loadPreferences) throw new Error("useSharedPreferences must be used within SharedPreferencesController");
  return loadPreferences;
};

export const SharedPreferencesController = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const { callApi } = useAPI();
  const userId = user?.id;
  const callApiRef = useRef(callApi);
  useEffect(() => {
    callApiRef.current = callApi;
  }, [callApi]);
  const loadPreferences = useMemo(() => {
    // Both controllers share one promise per user, independent of callApi identity churn upstream.
    let request: Promise<UserPreferences | null> | undefined;
    return () => {
      if (!userId) return Promise.resolve(null);
      request ??= (async () => {
        try {
          const response = await callApiRef.current<UserPreferences>("preferences", {
            suppressError: true,
            suppressUnauthorizedRedirect: true,
          });
          return response && !response.error ? response : null;
        } catch {
          return null;
        }
      })();
      return request;
    };
  }, [userId]);

  return <PreferencesContext.Provider value={loadPreferences}>{children}</PreferencesContext.Provider>;
};
