import type { MessageKey } from "../../zh-CN";
import { actions } from "./actions";
import { errors } from "./errors";
import { panels } from "./panels";
import { toolbar } from "./toolbar";

export const editor = {
  ...toolbar,
  ...panels,
  ...actions,
  ...errors,
} satisfies Record<Extract<MessageKey, `editor.${string}`>, string>;
