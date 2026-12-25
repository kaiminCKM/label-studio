import { StrictMode } from "react";
import { Provider } from "jotai";
import { act, render, waitFor } from "@testing-library/react";
import { getLocale, setLocale } from "@humansignal/core";
import { ThemeController } from "../Theme/ThemeController";
import { THEME_PREFERENCE_KEY } from "../Theme/themePreference";
import * as AuthProviderModule from "@humansignal/core/providers/AuthProvider";
import * as ApiProviderModule from "../../providers/ApiProvider";
import { LanguageController } from "./LanguageController";
import { SharedPreferencesController, useSharedPreferences } from "./SharedPreferencesController";
import { useSelectLanguage } from "./useSelectLanguage";

const Probe = ({ onLoad }: { onLoad: (load: () => Promise<unknown>) => void }) => {
  onLoad(useSharedPreferences());
  return null;
};

const LanguageSelector = ({ onSelect }: { onSelect: (select: (locale: "zh-CN" | "en-US") => void) => void }) => {
  onSelect(useSelectLanguage());
  return null;
};

describe("SharedPreferencesController", () => {
  let callApi: ReturnType<typeof mock>;
  let userId: number | undefined;

  const renderControllers = () =>
    render(
      <Provider>
        <SharedPreferencesController>
          <ThemeController>
            <LanguageController>
              <Probe onLoad={(load) => void load()} />
            </LanguageController>
          </ThemeController>
        </SharedPreferencesController>
      </Provider>,
    );

  beforeEach(() => {
    setLocale("zh-CN");
    userId = 7;
    callApi = mock(async () => ({ locale: "en-US", theme: "dark" }));
    spyOn(AuthProviderModule, "useAuth").mockImplementation(
      () => ({ user: userId ? ({ id: userId } as never) : null }) as never,
    );
    spyOn(ApiProviderModule, "useAPI").mockReturnValue({ callApi } as never);
  });

  afterEach(() => {
    setLocale("zh-CN");
  });

  it("shares one preferences request between consumers under StrictMode", async () => {
    let loadFirst!: () => Promise<unknown>;
    let loadSecond!: () => Promise<unknown>;
    const { rerender } = render(
      <StrictMode>
        <Provider>
          <SharedPreferencesController>
            <ThemeController>
              <LanguageController>
                <Probe onLoad={(load) => (loadFirst = load)} />
                <Probe onLoad={(load) => (loadSecond = load)} />
              </LanguageController>
            </ThemeController>
          </SharedPreferencesController>
        </Provider>
      </StrictMode>,
    );

    await waitFor(() => expect(getLocale()).toBe("en-US"));
    await waitFor(() => expect(localStorage.getItem(THEME_PREFERENCE_KEY)).toBe("Dark"));
    expect(callApi).toHaveBeenCalledTimes(1);
    expect(callApi).toHaveBeenCalledWith("preferences", {
      suppressError: true,
      suppressUnauthorizedRedirect: true,
    });
    expect(await loadFirst()).toEqual(await loadSecond());
    rerender(
      <StrictMode>
        <Provider>
          <SharedPreferencesController>
            <ThemeController>
              <LanguageController>
                <Probe onLoad={(load) => (loadFirst = load)} />
                <Probe onLoad={(load) => (loadSecond = load)} />
              </LanguageController>
            </ThemeController>
          </SharedPreferencesController>
        </Provider>
      </StrictMode>,
    );
    expect(callApi).toHaveBeenCalledTimes(1);
  });

  it("does not refetch preferences when callApi identity changes", async () => {
    const view = renderControllers();
    await waitFor(() => expect(callApi).toHaveBeenCalledTimes(1));

    const nextCallApi = mock(async () => ({ locale: "zh-CN" }));
    spyOn(ApiProviderModule, "useAPI").mockReturnValue({ callApi: nextCallApi } as never);
    view.rerender(
      <Provider>
        <SharedPreferencesController>
          <ThemeController>
            <LanguageController>
              <Probe onLoad={(load) => void load()} />
            </LanguageController>
          </ThemeController>
        </SharedPreferencesController>
      </Provider>,
    );

    await waitFor(() => expect(nextCallApi).not.toHaveBeenCalled());
    expect(callApi).toHaveBeenCalledTimes(1);
  });

  it("starts a request when the user becomes authenticated", async () => {
    userId = undefined;
    const view = renderControllers();
    await waitFor(() => expect(callApi).not.toHaveBeenCalled());

    userId = 8;
    view.rerender(
      <SharedPreferencesController>
        <LanguageController>
          <Probe onLoad={(load) => void load()} />
        </LanguageController>
      </SharedPreferencesController>,
    );

    await waitFor(() => expect(callApi).toHaveBeenCalledTimes(1));
  });

  it("applies a language selection immediately and patches only the locale preference", async () => {
    let selectLanguage!: (locale: "zh-CN" | "en-US") => void;
    render(<LanguageSelector onSelect={(select) => (selectLanguage = select)} />);

    await act(async () => selectLanguage("en-US"));

    expect(getLocale()).toBe("en-US");
    expect(callApi).toHaveBeenCalledWith("updatePreferences", {
      suppressError: true,
      suppressUnauthorizedRedirect: true,
      body: { locale: "en-US" },
    });
  });

  it("keeps the local locale when the request fails", async () => {
    callApi.mockImplementation(async () => {
      throw new Error("request failed");
    });

    renderControllers();

    await waitFor(() => expect(callApi).toHaveBeenCalledTimes(1));
    expect(getLocale()).toBe("zh-CN");
  });

  it("does not overwrite a same-locale selection while preferences are pending", async () => {
    let resolveRequest!: (value: { locale: string }) => void;
    let selectLanguage!: (locale: "zh-CN" | "en-US") => void;
    callApi.mockImplementation(() => new Promise((resolve) => (resolveRequest = resolve)));

    const view = render(
      <Provider>
        <SharedPreferencesController>
          <ThemeController>
            <LanguageController>
              <Probe onLoad={(load) => void load()} />
              <LanguageSelector onSelect={(select) => (selectLanguage = select)} />
            </LanguageController>
          </ThemeController>
        </SharedPreferencesController>
      </Provider>,
    );
    await waitFor(() => expect(callApi).toHaveBeenCalledTimes(1));
    act(() => selectLanguage("zh-CN"));
    await act(async () => resolveRequest({ locale: "en-US" }));

    expect(getLocale()).toBe("zh-CN");
    expect(callApi).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it("sends silent preferences requests without unauthorized redirects", async () => {
    let selectLanguage!: (locale: "zh-CN" | "en-US") => void;
    render(<LanguageSelector onSelect={(select) => (selectLanguage = select)} />);

    await act(async () => selectLanguage("en-US"));

    expect(callApi).toHaveBeenCalledWith("updatePreferences", {
      suppressError: true,
      suppressUnauthorizedRedirect: true,
      body: { locale: "en-US" },
    });
  });

  it("ignores a late response after the language controller unmounts", async () => {
    let resolveRequest!: (value: { locale: string }) => void;
    callApi.mockImplementation(() => new Promise((resolve) => (resolveRequest = resolve)));

    const view = renderControllers();
    await waitFor(() => expect(callApi).toHaveBeenCalledTimes(1));
    view.unmount();
    await act(async () => resolveRequest({ locale: "en-US" }));

    expect(getLocale()).toBe("zh-CN");
  });
});
