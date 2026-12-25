import { formatDate } from "@humansignal/core";

const DATE_TIME_OPTIONS = {
  year: "numeric",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
};

const isValidDate = (date) => !Number.isNaN(date.getTime());

export const formatDateTime = (date) => formatDate(date, DATE_TIME_OPTIONS);

export const DateTimeCell = (column) => {
  const date = new Date(column.value);

  return column.value ? (
    <div style={{ whiteSpace: "nowrap" }}>{isValidDate(date) ? formatDateTime(date) : ""}</div>
  ) : (
    ""
  );
};

DateTimeCell.displayType = false;
