import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { themeAtom } from "@humansignal/ui";
import { useAuth } from "@humansignal/core/providers/AuthProvider";
import { useAPI } from "../../providers/ApiProvider";
import {
  DARK_SCHEME_QUERY,
  type ThemePreference,
  applyThemeToDocument,
  fromApiThemePreference,
  resolveAppliedTheme,
  systemPrefersDark,
  themePreferenceAtom,
  toApiThemePreference,
  writeStoredThemePreference,
} from "./themePreference";

interface ThemeContextValue {
  preference: ThemePreference;
  selectThemePreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeController");
  return context;
};

export const ThemeController = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const { callApi } = useAPI();
  const preference = useAtomValue(themePreferenceAtom);
  const setPreference = useSetAtom(themePreferenceAtom);
  const setAppliedTheme = useSetAtom(themeAtom);
  const [systemIsDark, setSystemIsDark] = useState(systemPrefersDark);
  const preferenceRef = useRef(preference);
  preferenceRef.current = preference;
  const syncedUserIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mediaQuery = window.matchMedia(DARK_SCHEME_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setSystemIsDark(event.matches);
    setSystemIsDark(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useLayoutEffect(() => {
    const applied = resolveAppliedTheme(preference, systemIsDark);
    applyThemeToDocument(applied);
    setAppliedTheme(applied);
  }, [preference, systemIsDark, setAppliedTheme]);

  useEffect(() => {
    if (!user?.id) {
      syncedUserIdRef.current = null;
      return;
    }
    if (syncedUserIdRef.current === user.id) return;
    syncedUserIdRef.current = user.id;
    const preferenceBeforeRequest = preferenceRef.current;
    let cancelled = false;

    const loadPreferences = async () => {
      try {
        const response = await callApi<{ theme?: unknown }>("preferences", { suppressError: true });
        if (cancelled || !response || response.error) return;
        const serverPreference = fromApiThemePreference(response.theme);
        if (!serverPreference || preferenceRef.current !== preferenceBeforeRequest) return;
        writeStoredThemePreference(serverPreference);
        setPreference(serverPreference);
      } catch {
        // local preference remains when remote preferences are unavailable
      }
    };

    void loadPreferences();
    return () => {
      cancelled = true;
    };
  }, [user?.id, callApi, setPreference]);

  const selectThemePreference = useCallback(
    (nextPreference: ThemePreference) => {
      writeStoredThemePreference(nextPreference);
      setPreference(nextPreference);
      if (!user?.id) return;
      void callApi("updatePreferences", {
        suppressError: true,
        body: { theme: toApiThemePreference(nextPreference) },
      }).catch(() => {});
    },
    [callApi, setPreference, user?.id],
  );

  const contextValue = useMemo(() => ({ preference, selectThemePreference }), [preference, selectThemePreference]);

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};
