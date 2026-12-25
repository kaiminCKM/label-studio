import { afterEach, describe, expect, it } from "bun:test";
import { render, screen } from "@testing-library/react";
import { setLocale } from "@humansignal/core";
import production from "../../env/production";
import Messages from "../messages";

afterEach(() => {
  setLocale("zh-CN");
});

describe("messages i18n", () => {
  it("evaluates constants in the current locale at access time", () => {
    setLocale("zh-CN");
    expect(Messages.DONE).toBe("完成！");
    expect(Messages.NO_COMP_LEFT).toBe("没有更多标注了");
    expect(Messages.CONFIRM_TO_DELETE_ALL_REGIONS).toBe("请确认要删除所有已标注区域");

    setLocale("en-US");
    expect(Messages.DONE).toBe("Done!");
    expect(Messages.NO_COMP_LEFT).toBe("No more annotations");
    expect(Messages.CONFIRM_TO_DELETE_ALL_REGIONS).toBe("Please confirm you want to delete all labeled regions");

    expect(Messages.URL_CORS_DOCS).toContain("labelstud.io");
    expect(Messages.URL_TAGS_DOCS).toContain("labelstud.io");
  });

  it("renders tree validation prose in zh-CN and en-US while escaping dynamic values", () => {
    setLocale("zh-CN");
    const zh = Messages.ERR_REQUIRED({ modelName: "<Image>", field: "value&" });
    expect(zh).toContain("为");
    expect(zh).toContain("&lt;Image&gt;");
    expect(zh).toContain("value&amp;");
    expect(zh).not.toContain("<Image>");

    setLocale("en-US");
    const en = Messages.ERR_TAG_NOT_FOUND({ modelName: "Labels", field: "toName", value: "img" });
    expect(en).toBe("Tag with name <b>img</b> does not exist in the config. Referenced by <b>Labels#toName</b>.");
    expect(en).not.toContain("不存在");
  });

  it("renders loading errors as HTML strings with data-testid, encoded href and escaped values", () => {
    setLocale("zh-CN");
    const url = 'https://example.com/a b?x=<script>"';
    const zhHttp = Messages.ERR_LOADING_HTTP({ attr: "audio<", url, error: "<boom>" });

    expect(typeof zhHttp).toBe("string");
    expect(zhHttp).toContain('data-testid="error:http"');
    expect(zhHttp).toContain("从 <code>audio&lt;</code> 值加载 URL 时出现问题");
    expect(zhHttp).toContain("<code>&lt;boom&gt;</code>");
    expect(zhHttp).toContain(`href="${encodeURI(url)}"`);
    expect(zhHttp).toContain("&lt;script&gt;&quot;");
    expect(zhHttp).not.toContain("<script>");
    expect(zhHttp).not.toContain("<boom>");

    const zhS3 = Messages.ERR_LOADING_S3({ attr: "value", url });
    expect(zhS3).toContain("请求参数无效");
    expect(zhS3).toContain(`href="${encodeURI(url)}"`);
    expect(zhS3).not.toContain("<script>");

    const zhCors = Messages.ERR_LOADING_CORS({ attr: "value", url });
    expect(zhCors).toContain(Messages.URL_CORS_DOCS);
    expect(zhCors).toContain("网络可访问");
    expect(zhCors).not.toContain("<script>");

    setLocale("en-US");
    const enHttp = Messages.ERR_LOADING_HTTP({ attr: "value", url, error: "TypeError" });
    expect(enHttp).toContain("There was an issue loading URL");
    expect(enHttp).toContain("Technical description: <code>TypeError</code>");
    expect(enHttp).toContain("&lt;script&gt;");
  });

  it("returns JSX for audio loading errors with localized text and preserved testid", () => {
    setLocale("zh-CN");
    const { container, unmount } = render(
      <div>{Messages.ERR_LOADING_AUDIO({ attr: "audio<img>", url: "https://example.com/a.mp3", error: "boom" })}</div>,
    );

    expect(screen.getByTestId("error:audio")).toBeInTheDocument();
    expect(screen.getByText(/加载音频时出错/)).toBeInTheDocument();
    expect(screen.getByText("技术说明：boom")).toBeInTheDocument();
    expect(container.querySelector("code")?.textContent).toBe("audio<img>");
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText(/https:\/\/example\.com\/a\.mp3/)).toBeInTheDocument();
    unmount();

    setLocale("en-US");
    render(<div>{Messages.ERR_LOADING_AUDIO({ attr: "audio", url: "https://example.com/a.mp3", error: "boom" })}</div>);
    expect(screen.getByText(/Error while loading audio/)).toBeInTheDocument();
    expect(screen.getByText("Technical description: boom")).toBeInTheDocument();
    expect(screen.getByText(/URL: https:\/\/example\.com\/a\.mp3/)).toBeInTheDocument();
  });

  it("does not freeze messages after module load when locale switches", () => {
    setLocale("zh-CN");
    const zh = Messages.ERR_INTERNAL({ value: "TypeError: x < y" });
    expect(zh).toContain("内部错误");
    expect(zh).toContain("TypeError: x &lt; y");

    setLocale("en-US");
    const en = Messages.ERR_INTERNAL({ value: "TypeError: x < y" });
    expect(en).toContain("Internal error");
    expect(en).toContain("TypeError: x &lt; y");
  });

  it("keeps configureApplication messages dynamic while honoring overrides", () => {
    const application = production.configureApplication({ messages: { CUSTOM: "Custom" } });

    setLocale("zh-CN");
    expect(application.messages.DONE).toBe("完成！");
    expect(application.messages.CUSTOM).toBe("Custom");

    setLocale("en-US");
    expect(application.messages.DONE).toBe("Done!");
    expect(application.messages.CUSTOM).toBe("Custom");
  });
});
