import type { MessageKey } from "../zh-CN";

export const language = {
  "language.title": "Language",
  "language.zhCN": "中文",
  "language.enUS": "English",
} satisfies Record<Extract<MessageKey, `language.${string}`>, string>;
