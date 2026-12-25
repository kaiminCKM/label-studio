import { useT } from "@humansignal/core";
import { AccountSubmenu } from "./AccountSubmenu";
import { LanguageOptions } from "../Language/LanguageOptions";
import "./AccountMenu.prefix.css";

export const LanguageSubmenu = () => {
  const t = useT();
  return (
    <AccountSubmenu label={t("language.title")}>
      <LanguageOptions />
    </AccountSubmenu>
  );
};
