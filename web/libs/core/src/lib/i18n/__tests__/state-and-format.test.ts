import { act, renderHook } from "@testing-library/react";
import { formatDate, formatFileSize, formatNumber } from "../format";
import { useLocale, useT } from "../hooks";
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, getLocale, readStoredLocale, setLocale, subscribeLocale } from "../state";
import { t } from "../translate";

describe("i18n state and formatting", () => {
  beforeEach(() => {
    localStorage.clear();
    setLocale("zh-CN");
  });

  it("initializes from persisted storage when the module is loaded again", async () => {
    localStorage.clear();
    const initial = await import("../state.ts?initial");
    expect(initial.getLocale()).toBe("zh-CN");
    expect(document.documentElement.lang).toBe("zh-CN");

    initial.setLocale("en-US");
    const refreshed = await import("../state.ts?refreshed");
    expect(refreshed.getLocale()).toBe("en-US");
    expect(document.documentElement.lang).toBe("en-US");

    localStorage.setItem(LOCALE_STORAGE_KEY, "fr-FR");
    const invalid = await import("../state.ts?invalid");
    expect(invalid.getLocale()).toBe("zh-CN");
    expect(document.documentElement.lang).toBe("zh-CN");
  });

  it("defaults to zh-CN and persists locale changes with notifications", () => {
    expect(DEFAULT_LOCALE).toBe("zh-CN");
    expect(getLocale()).toBe("zh-CN");
    expect(document.documentElement.lang).toBe("zh-CN");

    const listener = mock(() => {});
    const unsubscribe = subscribeLocale(listener);

    setLocale("en-US");

    expect(getLocale()).toBe("en-US");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en-US");
    expect(readStoredLocale()).toBe("en-US");
    expect(document.documentElement.lang).toBe("en-US");
    expect(listener).toHaveBeenCalledWith("en-US");
    unsubscribe();
    setLocale("zh-CN");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("reads stored locales and falls back for invalid or inaccessible storage", () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, "en-US");
    expect(readStoredLocale()).toBe("en-US");
    localStorage.setItem(LOCALE_STORAGE_KEY, "fr-FR");
    expect(readStoredLocale()).toBe("zh-CN");

    const getItem = spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    expect(readStoredLocale()).toBe("zh-CN");
    getItem.mockRestore();

    const setItem = spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    expect(() => setLocale("en-US")).not.toThrow();
    expect(getLocale()).toBe("en-US");
    expect(document.documentElement.lang).toBe("en-US");
    setItem.mockRestore();
  });

  it("rerenders locale hooks without a provider", () => {
    const { result } = renderHook(() => ({ locale: useLocale(), translate: useT() }));

    expect(result.current.locale).toBe("zh-CN");
    expect(result.current.translate("nav.item.projects")).toBe("项目");

    act(() => setLocale("en-US"));

    expect(result.current.locale).toBe("en-US");
    expect(result.current.translate("nav.item.projects")).toBe("Projects");
  });

  it("uses the active locale for translations and Intl formatting", () => {
    setLocale("en-US");
    expect(t("nav.item.projects")).toBe("Projects");
    expect(formatNumber(1234.5)).toBe("1,234.5");
    expect(formatDate(new Date(2024, 0, 2), { dateStyle: "long" })).toContain("January");
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(1572864)).toBe("1.5 MB");
    expect(formatFileSize(Number.NaN)).toBe("—");

    setLocale("zh-CN");
    expect(formatNumber(1234.5)).toBe("1,234.5");
    expect(formatDate(new Date(2024, 0, 2), { dateStyle: "long" })).toContain("1月");
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(1572864)).toBe("1.5 MB");
    expect(formatFileSize(-1)).toBe("—");
  });
});
