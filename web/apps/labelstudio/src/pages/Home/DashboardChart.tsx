import { formatDate, formatNumber, useLocale } from "@humansignal/core";
import { Typography } from "@humansignal/ui";
import { homeMessage } from "./messages";

interface TrendItem {
  date: string;
  count: number;
}

export const DashboardChart = ({ items }: { items: TrendItem[] }) => {
  useLocale();
  const maxCount = Math.max(...items.map((item) => item.count), 1);

  return (
    <section className="flex min-w-0 flex-col gap-base overflow-hidden" aria-labelledby="dashboard-trend-title">
      <Typography id="dashboard-trend-title" size="medium" className="break-words font-medium">
        {homeMessage("trend")}
      </Typography>
      <div className="flex items-end gap-tighter border-b border-neutral-border-subtle px-tight">
        {items.map((item, index) => {
          const height = (item.count / maxCount) * 100;
          const date = new Date(`${item.date}T00:00:00Z`);
          const showLabel = index % 3 === 0 || index === items.length - 1;
          return (
            <div key={item.date} className="flex min-w-0 flex-1 flex-col gap-tight">
              <div className="flex aspect-[1/8] flex-col justify-end">
                <span className="text-center text-body-smaller text-neutral-content-subtler">
                  {formatNumber(item.count)}
                </span>
                <div className="relative min-h-0 flex-1">
                  <div
                    className="absolute bottom-0 w-full rounded-t-sm bg-primary-surface"
                    style={{ height: `${height}%` }}
                    role="img"
                    aria-label={`${formatDate(date, { month: "short", day: "numeric", timeZone: "UTC" })}: ${formatNumber(item.count)}`}
                  />
                </div>
              </div>
              {showLabel ? (
                <span className="whitespace-nowrap text-center text-body-smaller text-neutral-content-subtler">
                  {formatDate(date, { month: "numeric", day: "numeric", timeZone: "UTC" })}
                </span>
              ) : (
                <span aria-hidden="true">&nbsp;</span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
