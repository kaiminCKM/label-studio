import { useT, useLocale, type Locale } from "@humansignal/core";
import { IconCheck } from "@humansignal/icons";
import { Button, useDropdown } from "@humansignal/ui";
import { useSelectLanguage } from "./useSelectLanguage";

const LANGUAGE_OPTIONS: { value: Locale; key: "language.zhCN" | "language.enUS" }[] = [
  { value: "zh-CN", key: "language.zhCN" },
  { value: "en-US", key: "language.enUS" },
];

export const LanguageOptions = () => {
  const t = useT();
  const locale = useLocale();
  const selectLanguage = useSelectLanguage();
  const dropdown = useDropdown();

  return LANGUAGE_OPTIONS.map((option) => {
    const selected = locale === option.value;
    return (
      <Button
        key={option.value}
        type="button"
        role="menuitemradio"
        aria-checked={selected}
        variant="neutral"
        look="ghost"
        className={`lsf-main-menu__item lsf-account-theme-option${selected ? " lsf-account-theme-option_selected" : ""}`}
        onClick={() => {
          selectLanguage(option.value);
          dropdown?.close?.();
        }}
        trailing={selected && <IconCheck className="lsf-account-theme-option__check" aria-hidden="true" />}
      >
        {t(option.key)}
      </Button>
    );
  });
};
