import { ThemeOptions } from "../Theme/ThemeOptions";
import { AccountSubmenu } from "./AccountSubmenu";
import "./AccountMenu.prefix.css";

export const ThemeSubmenu = () => (
  <AccountSubmenu label="主题">
    <ThemeOptions />
  </AccountSubmenu>
);
