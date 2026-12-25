import type { MessageKey } from "../zh-CN";

export const theme = {
  "theme.title": "Theme",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.system": "Follow system",
} satisfies Record<Extract<MessageKey, `theme.${string}`>, string>;
