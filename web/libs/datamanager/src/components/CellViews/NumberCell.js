import { formatNumber } from "@humansignal/core";
import { isDefined } from "../../utils/utils";

export const NumberCell = (column) => {
  if (!isDefined(column.value)) return "";
  const number = Number(column.value);
  if (!Number.isFinite(number)) return String(column.value);
  return formatNumber(number, { maximumFractionDigits: number % 1 === 0 ? 0 : 3 });
};

// NumberCell.userSelectable = false;
