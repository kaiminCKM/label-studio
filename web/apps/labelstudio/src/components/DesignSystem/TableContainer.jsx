export const TableContainer = ({
  title,
  description,
  extra,
  children,
  footer,
  className = "",
  contentClassName = "",
  ...rest
}) => (
  <div
    className={`flex flex-col overflow-hidden rounded-8 border border-component-card-border bg-component-card-surface ${className}`}
    {...rest}
  >
    {title || description || extra ? (
      <div className="flex flex-wrap items-start justify-between gap-tight border-b border-component-card-border px-base py-tight">
        <div className="flex min-w-0 flex-col gap-tightest">
          {title ? <div className="text-title-small font-semibold text-neutral-content">{title}</div> : null}
          {description ? (
            <div className="text-body-small leading-body-small text-neutral-content-subtler">{description}</div>
          ) : null}
        </div>
        {extra ? <div className="flex shrink-0 items-center gap-tight">{extra}</div> : null}
      </div>
    ) : null}
    <div
      className={`w-full overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_thead]:bg-component-table-header-surface [&_th]:border-b [&_th]:border-component-table-border [&_th]:bg-component-table-header-surface [&_th]:px-tight [&_th]:py-tight [&_th]:text-left [&_th]:text-label-small [&_th]:font-medium [&_th]:leading-label-small [&_th]:text-component-table-header-content [&_td]:border-b [&_td]:border-component-table-border [&_td]:bg-component-table-row-surface [&_td]:px-tight [&_td]:py-tight [&_td]:text-body-small [&_td]:leading-body-small [&_td]:text-neutral-content [&_tbody_tr:hover_td]:bg-component-table-row-hover [&_tbody_tr:last-child_td]:border-b-0 ${contentClassName}`}
    >
      {children}
    </div>
    {footer ? (
      <div className="border-t border-component-card-border px-base py-tight text-label-small text-neutral-content-subtler">
        {footer}
      </div>
    ) : null}
  </div>
);
