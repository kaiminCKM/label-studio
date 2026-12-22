import { Button } from "@humansignal/ui";

export const FilterBar = ({
  children,
  actions,
  onRefresh,
  refreshLabel,
  refreshIcon,
  refreshDisabled = false,
  className = "",
  ...rest
}) => {
  const showRefresh = Boolean(onRefresh && refreshLabel);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-tight rounded-8 border border-component-filter-bar-border bg-component-filter-bar-surface p-tight ${className}`}
      {...rest}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-tight">{children}</div>
      {actions || showRefresh ? (
        <div className="flex shrink-0 items-center gap-tight">
          {actions}
          {showRefresh ? (
            <Button
              type="button"
              variant="neutral"
              look="outlined"
              size="small"
              onClick={onRefresh}
              disabled={refreshDisabled}
            >
              <span className="inline-flex items-center gap-tightest">
                {refreshIcon}
                {refreshLabel}
              </span>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
