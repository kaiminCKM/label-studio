import { FunnelSimpleIcon } from "@humansignal/icons";
import { useT } from "@humansignal/core";
import { Button } from "../button/button";
import { Select } from "../select/select";
import { FilterPill } from "./filter-pill";
import styles from "./filter-shell.module.css";
import type { FilterShellProps } from "./types";

export const FilterShell = ({
  filters,
  addFilter,
  onReset,
  resetLabel,
  resetDisabled = false,
  trailing,
  "aria-label": ariaLabel,
}: FilterShellProps) => {
  const t = useT();
  const addFilterOptions =
    addFilter?.options.map(({ id, label, group }) => ({
      value: id,
      label,
      group,
    })) ?? [];

  return (
    <div role="region" aria-label={ariaLabel ?? t("ui.filtersAria")} className={styles.shell}>
      <div className={styles.filters}>
        {addFilter && (
          <Select
            options={addFilterOptions}
            searchable
            groupBy="group"
            isInline
            placeholder={t("ui.addFilter")}
            searchPlaceholder={addFilter.searchPlaceholder ?? t("ui.searchFilters")}
            disabled={addFilter.disabled || addFilterOptions.length === 0}
            dataTestid="filter-shell-add-filter"
            triggerClassName={styles.addFilterTrigger}
            triggerProps={{ "aria-label": t("ui.addFilter") }}
            value={null}
            renderSelected={() => (
              <span className={styles.addFilterLabel}>
                <FunnelSimpleIcon size={20} aria-hidden="true" className={styles.addFilterIcon} />
                {t("ui.addFilter")}
              </span>
            )}
            onChange={(id) => addFilter.onSelect(id)}
          />
        )}
        {filters.map((filter) => (
          <FilterPill key={filter.id} {...filter} />
        ))}
        {onReset && (
          <Button
            type="button"
            look="ghost"
            variant="neutral"
            size="small"
            data-testid="filter-shell-reset"
            className={styles.resetButton}
            disabled={resetDisabled}
            onClick={onReset}
          >
            {resetLabel ?? t("common.reset")}
          </Button>
        )}
        {trailing}
      </div>
    </div>
  );
};
