import { useT } from "@humansignal/core";
import { ThemeOptions } from "../Theme/ThemeOptions";
import { AccountSubmenu } from "./AccountSubmenu";
import "./AccountMenu.prefix.css";

export const ThemeSubmenu = () => {
  const t = useT();
  return (
    <AccountSubmenu label={t("theme.title")}>
      <ThemeOptions />
    </AccountSubmenu>
  );
};
