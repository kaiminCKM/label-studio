import { enUS } from "../locales/en-US";
import { zhCN } from "../locales/zh-CN";
import { setLocale } from "../state";
import { t } from "../translate";

describe("i18n translate", () => {
  beforeEach(() => {
    setLocale("zh-CN");
  });

  it("interpolates parameters", () => {
    setLocale("en-US");
    expect(t("common.itemCount", { count: 2 })).toBe("2 items");
  });

  it("selects plural messages for both supported locales", () => {
    setLocale("en-US");
    expect(t("common.itemCount", { count: 1 })).toBe("1 item");
    expect(t("common.itemCount", { count: 2 })).toBe("2 items");

    setLocale("zh-CN");
    expect(t("common.itemCount", { count: 1 })).toBe("1 项");
    expect(t("common.itemCount", { count: 2 })).toBe("2 项");
  });

  it("returns the original key when it is missing in both dictionaries", () => {
    expect(t("missing.key")).toBe("missing.key");
  });

  it("does not treat object prototype names as dictionary entries", () => {
    expect(t("toString")).toBe("toString");
  });

  it("keeps the Chinese language name in English mode", () => {
    setLocale("en-US");
    expect(t("language.zhCN")).toBe("中文");
  });

  it("warns once per missing key in development", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    t("missing.unique");
    t("missing.unique");
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("exhausts current-language plural candidates before falling back to another language", () => {
    setLocale("en-US");
    const singular = enUS["common.itemCount_one"];
    const projects = enUS["nav.item.projects"];
    try {
      Reflect.deleteProperty(enUS, "common.itemCount_one");
      expect(t("common.itemCount", { count: 1 })).toBe("1 items");
      Reflect.deleteProperty(enUS, "nav.item.projects");
      expect(t("nav.item.projects")).toBe("项目");
    } finally {
      enUS["common.itemCount_one"] = singular;
      enUS["nav.item.projects"] = projects;
    }
  });

  it("does not warn about missing translations in production", () => {
    const previousEnvironment = process.env.NODE_ENV;
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    try {
      process.env.NODE_ENV = "production";
      expect(t("missing.production")).toBe("missing.production");
      expect(warn).not.toHaveBeenCalled();
    } finally {
      if (previousEnvironment === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousEnvironment;
      warn.mockRestore();
    }
  });

  it("keeps the locale key sets identical", () => {
    expect(Object.keys(enUS).sort()).toEqual(Object.keys(zhCN).sort());
  });
});
