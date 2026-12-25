import { account } from "./account";
import { common } from "./common";
import { language } from "./language";
import { home } from "./home";
import { nav } from "./nav";
import { settings } from "./settings";
import { shell } from "./shell";
import { theme } from "./theme";
import { organization } from "./organization";
import { projects } from "./projects";
import { ui } from "./ui";
import { datamanager } from "./datamanager";
import { editor } from "./editor";
import type { MessageKey } from "../zh-CN";

export const enUS = {
  ...common,
  ...nav,
  ...shell,
  ...account,
  ...theme,
  ...language,
  ...home,
  ...settings,
  ...organization,
  ...projects,
  ...ui,
  ...datamanager,
  ...editor,
} satisfies Record<MessageKey, string>;
