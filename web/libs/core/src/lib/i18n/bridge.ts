import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, getLocale, readStoredLocale, setLocale } from "./state";
import { LOCALES, type Locale } from "./types";

export const LOCALE_MESSAGE_TYPE = "lsf:locale";

const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const applyLocale = (next: Locale): void => {
  if (getLocale() !== next) setLocale(next);
};

export const resolveInitialLocale = (explicit?: unknown): Locale => {
  if (explicit !== undefined) return isLocale(explicit) ? explicit : DEFAULT_LOCALE;
  return readStoredLocale();
};

/**
 * Applies an optional injected locale while preserving shared core state when
 * no explicit value or valid persisted preference is available.
 */
export const initializeLocale = (explicit?: unknown): Locale => {
  if (explicit !== undefined) {
    const next = isLocale(explicit) ? explicit : DEFAULT_LOCALE;
    applyLocale(next);
    return next;
  }

  try {
    const stored = globalThis.localStorage?.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) applyLocale(stored);
  } catch {
    // Restricted browser contexts fall back to the in-memory core locale.
  }
  return getLocale();
};

export const readLocaleMessage = (data: unknown): Locale | null => {
  if (!isRecord(data) || data.type !== LOCALE_MESSAGE_TYPE || !isLocale(data.locale)) return null;
  return data.locale;
};

export interface LocaleBridgeWindow {
  addEventListener(type: string, listener: (event: any) => void): void;
  removeEventListener(type: string, listener: (event: any) => void): void;
  location?: { origin?: string };
  parent?: unknown;
}

export const isTrustedLocaleMessage = (
  event: Pick<MessageEvent, "origin" | "source">,
  targetWindow: LocaleBridgeWindow,
): boolean => {
  const origin = event.origin;
  const sameOrigin = Boolean(origin) && origin === targetWindow.location?.origin;
  const parent = targetWindow.parent;
  const fromParent = Boolean(parent) && parent !== targetWindow && event.source === parent;
  return sameOrigin || fromParent;
};

interface BridgeHandle {
  refs: number;
  cleanup: () => void;
}

const bridgeHandles = new WeakMap<LocaleBridgeWindow, BridgeHandle>();

export const startLocaleBridge = (targetWindow: LocaleBridgeWindow = window): (() => void) => {
  if (typeof targetWindow?.addEventListener !== "function") return () => {};

  const existing = bridgeHandles.get(targetWindow);
  if (existing) {
    existing.refs += 1;
    let disposed = false;
    return () => {
      if (disposed) return;
      disposed = true;
      existing.refs -= 1;
      if (existing.refs === 0) {
        existing.cleanup();
        bridgeHandles.delete(targetWindow);
      }
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== LOCALE_STORAGE_KEY) return;
    if (isLocale(event.newValue)) applyLocale(event.newValue);
  };

  const onMessage = (event: MessageEvent) => {
    if (!isTrustedLocaleMessage(event, targetWindow)) return;
    const next = readLocaleMessage(event.data);
    if (next) applyLocale(next);
  };

  targetWindow.addEventListener("storage", onStorage);
  targetWindow.addEventListener("message", onMessage);

  const handle: BridgeHandle = {
    refs: 1,
    cleanup: () => {
      targetWindow.removeEventListener("storage", onStorage);
      targetWindow.removeEventListener("message", onMessage);
    },
  };
  bridgeHandles.set(targetWindow, handle);

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    handle.refs -= 1;
    if (handle.refs === 0) {
      handle.cleanup();
      bridgeHandles.delete(targetWindow);
    }
  };
};
