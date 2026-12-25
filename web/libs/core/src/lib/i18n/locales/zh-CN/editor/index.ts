import { actions } from "./actions";
import { errors } from "./errors";
import { panels } from "./panels";
import { toolbar } from "./toolbar";

export const editor = {
  ...toolbar,
  ...panels,
  ...actions,
  ...errors,
};
