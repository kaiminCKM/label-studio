import {
  LOCALE_MESSAGE_TYPE,
  initializeLocale,
  isTrustedLocaleMessage,
  readLocaleMessage,
  resolveInitialLocale,
  startLocaleBridge,
  type LocaleBridgeWindow,
} from "../bridge";
import { LOCALE_STORAGE_KEY, getLocale, setLocale } from "../state";

const dispatchStorage = (key: string | null, newValue: string | null) => {
  const event = new Event("storage");
  Object.defineProperty(event, "key", { value: key });
  Object.defineProperty(event, "newValue", { value: newValue });
  window.dispatchEvent(event);
};

const dispatchMessage = (data: unknown, origin: string, source: unknown = null) => {
  const event = new Event("message");
  Object.defineProperties(event, {
    data: { value: data },
    origin: { value: origin },
    source: { value: source },
  });
  window.dispatchEvent(event);
};

const createFakeWindow = (origin: string, parent: unknown) => {
  const listeners = new Map<string, Set<(event: any) => void>>();
  let addCalls = 0;
  const target: LocaleBridgeWindow = {
    location: { origin },
    parent,
    addEventListener(type, listener) {
      addCalls += 1;
      const handlers = listeners.get(type) ?? new Set();
      handlers.add(listener);
      listeners.set(type, handlers);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
  };
  return {
    target,
    listeners,
    get addCalls() {
      return addCalls;
    },
    emit(type: string, event: unknown) {
      listeners.get(type)?.forEach((handler) => handler(event));
    },
  };
};

describe("i18n locale bridge", () => {
  beforeEach(() => {
    localStorage.clear();
    setLocale("zh-CN");
  });

  it("resolves initial locale from explicit input, then stored preference, then default", () => {
    expect(resolveInitialLocale("en-US")).toBe("en-US");
    expect(resolveInitialLocale("fr-FR")).toBe("zh-CN");
    localStorage.setItem(LOCALE_STORAGE_KEY, "en-US");
    expect(resolveInitialLocale()).toBe("en-US");
    localStorage.setItem(LOCALE_STORAGE_KEY, "fr-FR");
    setLocale("zh-CN");
    expect(resolveInitialLocale()).toBe("zh-CN");
  });

  it("initializes locale without overriding shared state when storage is unavailable", () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, "en-US");
    expect(initializeLocale()).toBe("en-US");
    expect(getLocale()).toBe("en-US");
    expect(initializeLocale("zh-CN")).toBe("zh-CN");
    expect(getLocale()).toBe("zh-CN");
    expect(initializeLocale("fr-FR")).toBe("zh-CN");

    setLocale("en-US");
    const getItem = spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    try {
      expect(initializeLocale()).toBe("en-US");
    } finally {
      getItem.mockRestore();
    }
  });

  it("validates locale message type and value", () => {
    expect(readLocaleMessage({ type: LOCALE_MESSAGE_TYPE, locale: "en-US" })).toBe("en-US");
    expect(readLocaleMessage({ type: LOCALE_MESSAGE_TYPE, locale: "fr-FR" })).toBeNull();
    expect(readLocaleMessage({ type: "other", locale: "en-US" })).toBeNull();
    expect(readLocaleMessage(null)).toBeNull();
    expect(readLocaleMessage("en-US")).toBeNull();
    const arrayMessage = Object.assign([], { type: LOCALE_MESSAGE_TYPE, locale: "en-US" });
    expect(readLocaleMessage(arrayMessage)).toBeNull();
  });

  it("accepts valid same-origin storage and message updates and ignores invalid values", () => {
    const stop = startLocaleBridge(window);
    try {
      dispatchStorage(LOCALE_STORAGE_KEY, "en-US");
      expect(getLocale()).toBe("en-US");

      dispatchStorage("other-key", "zh-CN");
      expect(getLocale()).toBe("en-US");

      dispatchStorage(LOCALE_STORAGE_KEY, "fr-FR");
      expect(getLocale()).toBe("en-US");

      dispatchMessage({ type: LOCALE_MESSAGE_TYPE, locale: "zh-CN" }, window.location.origin);
      expect(getLocale()).toBe("zh-CN");

      dispatchMessage({ type: LOCALE_MESSAGE_TYPE, locale: "fr-FR" }, window.location.origin);
      dispatchMessage({ type: "other", locale: "en-US" }, window.location.origin);
      dispatchMessage({ type: LOCALE_MESSAGE_TYPE, locale: "en-US" }, "https://untrusted.example");
      expect(getLocale()).toBe("zh-CN");
    } finally {
      stop();
    }
  });

  it("accepts parent messages from another origin but rejects other sources", () => {
    const parent = {};
    const untrusted = {};
    const fake = createFakeWindow("https://iframe.example", parent);
    const stop = startLocaleBridge(fake.target);
    try {
      expect(isTrustedLocaleMessage({ origin: "https://host.example", source: parent as any }, fake.target)).toBe(true);
      expect(isTrustedLocaleMessage({ origin: "https://host.example", source: untrusted as any }, fake.target)).toBe(
        false,
      );

      fake.emit("message", {
        data: { type: LOCALE_MESSAGE_TYPE, locale: "en-US" },
        origin: "https://host.example",
        source: parent,
      });
      expect(getLocale()).toBe("en-US");

      fake.emit("message", {
        data: { type: LOCALE_MESSAGE_TYPE, locale: "zh-CN" },
        origin: "https://untrusted.example",
        source: untrusted,
      });
      expect(getLocale()).toBe("en-US");

      fake.emit("message", {
        data: { type: LOCALE_MESSAGE_TYPE, locale: "fr-FR" },
        origin: "https://host.example",
        source: parent,
      });
      expect(getLocale()).toBe("en-US");
    } finally {
      stop();
    }
  });

  it("mounts listeners idempotently and removes them after all handles release", () => {
    const fake = createFakeWindow("https://editor.example", {});
    const stopFirst = startLocaleBridge(fake.target);
    const stopSecond = startLocaleBridge(fake.target);
    expect(fake.addCalls).toBe(2);

    stopFirst();
    stopFirst();
    expect(fake.listeners.get("storage")?.size).toBe(1);
    expect(fake.listeners.get("message")?.size).toBe(1);

    fake.emit("storage", { key: LOCALE_STORAGE_KEY, newValue: "en-US" });
    expect(getLocale()).toBe("en-US");

    stopSecond();
    stopSecond();
    expect(fake.listeners.get("storage")?.size ?? 0).toBe(0);
    expect(fake.listeners.get("message")?.size ?? 0).toBe(0);

    fake.emit("storage", { key: LOCALE_STORAGE_KEY, newValue: "zh-CN" });
    expect(getLocale()).toBe("en-US");
  });
});
