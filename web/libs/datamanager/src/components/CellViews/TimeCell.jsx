import { t } from "@humansignal/core";
import { isDefined } from "../../utils/utils";

const formatLocalizedTime = (totalSeconds) => {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "";
  if (totalSeconds < 1) return t("datamanager.time.lessThanOne");

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const parts = [];

  if (hours > 0) parts.push(t("datamanager.time.hours", { value: hours }));
  if (minutes > 0) parts.push(t("datamanager.time.minutes", { value: minutes }));
  if (secs > 0) parts.push(t("datamanager.time.seconds", { value: secs }));
  return parts.join(" ");
};

export const TimeCell = (column) => (isDefined(column.value) ? formatLocalizedTime(Number(column.value)) : "");
