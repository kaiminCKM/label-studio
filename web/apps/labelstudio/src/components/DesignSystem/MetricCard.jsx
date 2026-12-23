export const MetricCard = ({
  title,
  value,
  description,
  icon,
  progress,
  footer,
  progressLabel,
  className = "",
  ...rest
}) => {
  const hasProgress = typeof progress === "number" && Number.isFinite(progress);
  const clampedProgress = hasProgress ? Math.min(100, Math.max(0, progress)) : 0;

  return (
    <div
      className={`flex flex-col gap-tight rounded-8 border border-component-card-border bg-component-card-surface p-base ${className}`}
      {...rest}
    >
      <div className="flex items-start justify-between gap-tight">
        <div className="flex min-w-0 flex-col gap-tightest">
          <span className="text-label-medium text-neutral-content-subtle">{title}</span>
          <span className="text-title-large font-semibold leading-title-large text-neutral-content">{value}</span>
        </div>
        {icon ? (
          <span className="inline-flex shrink-0 items-center justify-center rounded-8 bg-primary-background p-tight text-primary-content">
            {icon}
          </span>
        ) : null}
      </div>
      {description ? (
        <div className="text-body-small leading-body-small text-neutral-content-subtler">{description}</div>
      ) : null}
      {hasProgress ? (
        <div className="flex items-center gap-tight">
          <div
            className="flex-1 overflow-hidden rounded-smallest bg-neutral-emphasis py-tightest"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clampedProgress}
            aria-label={progressLabel ?? (typeof title === "string" ? title : undefined)}
          >
            <div className="rounded-smallest bg-primary-surface py-tightest" style={{ width: `${clampedProgress}%` }} />
          </div>
          <span className="text-label-small tabular-nums text-neutral-content-subtle">{`${clampedProgress}%`}</span>
        </div>
      ) : null}
      {footer ? <div className="text-label-small text-neutral-content-subtler">{footer}</div> : null}
    </div>
  );
};
