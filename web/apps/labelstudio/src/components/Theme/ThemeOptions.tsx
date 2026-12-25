import { useT } from "@humansignal/core";
import { IconCheck } from "@humansignal/icons";
import { Button, useDropdown } from "@humansignal/ui";
import { useTheme } from "./ThemeController";
import type { ThemePreference } from "./themePreference";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "Light", label: "theme.light" },
  { value: "Dark", label: "theme.dark" },
  { value: "Auto", label: "theme.system" },
];

export const ThemeOptions = () => {
  const t = useT();
  const { preference, selectThemePreference } = useTheme();
  const dropdown = useDropdown();

  return THEME_OPTIONS.map((option) => {
    const selected = preference === option.value;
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
          selectThemePreference(option.value);
          dropdown?.close?.();
        }}
        trailing={selected && <IconCheck className="lsf-account-theme-option__check" aria-hidden="true" />}
      >
        {t(option.label)}
      </Button>
    );
  });
};
