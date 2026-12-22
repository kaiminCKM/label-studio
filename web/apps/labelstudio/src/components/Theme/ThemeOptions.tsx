import { IconCheck } from "@humansignal/icons";
import { useDropdown } from "@humansignal/ui";
import { type ThemePreference, useTheme } from "./ThemeController";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "Light", label: "浅色" },
  { value: "Dark", label: "深色" },
  { value: "Auto", label: "跟随系统" },
];

export const ThemeOptions = () => {
  const { preference, selectThemePreference } = useTheme();
  const dropdown = useDropdown();

  return THEME_OPTIONS.map((option) => {
    const selected = preference === option.value;
    return (
      <button
        key={option.value}
        type="button"
        role="menuitemradio"
        aria-checked={selected}
        className={`lsf-main-menu__item lsf-account-theme-option${selected ? " lsf-account-theme-option_selected" : ""}`}
        onClick={() => {
          selectThemePreference(option.value);
          dropdown?.close?.();
        }}
      >
        <span>{option.label}</span>
        {selected && <IconCheck className="lsf-account-theme-option__check" aria-hidden="true" />}
      </button>
    );
  });
};
