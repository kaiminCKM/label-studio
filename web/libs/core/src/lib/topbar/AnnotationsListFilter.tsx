/**
 * Filter toolbar for the annotations list (vertical layout).
 *
 * Layout: [ search input [x] ] [Filter ▾] [Sort ▾]
 *
 * - Search applies immediately on change with a clear button.
 * - Filter opens a popover with tri-state boolean status filters (Any / Is / Not);
 *   every change is applied instantly — no Apply step needed.
 * - Sort popover allows switching between Created at / Updated at; re-selecting
 *   the active field toggles ascending / descending order.
 */

import { useCallback, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  FunnelSimpleIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  SortAscendingIcon,
  SortDescendingIcon,
  XIcon,
} from "@humansignal/icons";
import { Badge, Button, Dropdown, Field, Message, Popover, Tooltip, type DropdownRef } from "@humansignal/ui";
import { SegmentedControl } from "@humansignal/ui";
import { cnb as cn } from "../utils/bem";
import { formatNumber, t as translate, useT } from "../i18n";
import {
  DEFAULT_ANNOTATIONS_LIST_FILTER,
  DEFAULT_ANNOTATIONS_LIST_STATUS_FILTERS,
  hasActiveStatusFilters,
  isFilterActive,
  REVIEW_STATUS_FIELDS,
} from "./annotations-list-filter";
import type {
  AnnotationCapabilities,
  AnnotationsListBooleanFilter,
  AnnotationsListFilter as FilterState,
  AnnotationsListSortField,
  AnnotationsListSortState,
  AnnotationsListStatusField,
  AnnotationsListTypeFilter,
} from "./types";
import "./AnnotationsListFilter.prefix.css";

const ICON_SIZE = 14;

export interface AnnotationsListFilterProps {
  filter: FilterState;
  onChange: (filter: FilterState) => void;
  capabilities: AnnotationCapabilities;
  filteredMatchCount: number;
  totalCount: number;
  sort: AnnotationsListSortState;
  onSortChange: (sort: AnnotationsListSortState) => void;
}

const BASE_STATUS_ROWS: { field: AnnotationsListStatusField; labelKey: string }[] = [
  { field: "draft", labelKey: "editor.toolbar.annotationHistoryDraft" },
  { field: "groundTruth", labelKey: "editor.toolbar.groundTruth" },
  { field: "skipped", labelKey: "editor.toolbar.skipped" },
  { field: "unresolvedComments", labelKey: "editor.toolbar.unresolvedComments" },
  { field: "accepted", labelKey: "editor.toolbar.annotationHistoryAccepted" },
  { field: "rejected", labelKey: "editor.toolbar.annotationHistoryRejected" },
  { field: "fixedAndAccepted", labelKey: "editor.toolbar.filterFixAndAccepted" },
];

const STATUS_DISABLED_TOOLTIP_KEYS: Partial<Record<AnnotationsListStatusField, string>> = {
  draft: "editor.toolbar.statusDraftDisabled",
  groundTruth: "editor.toolbar.statusGroundTruthDisabled",
  skipped: "editor.toolbar.statusSkippedDisabled",
  unresolvedComments: "editor.toolbar.statusUnresolvedCommentsDisabled",
  accepted: "editor.toolbar.statusAcceptedDisabled",
  rejected: "editor.toolbar.statusRejectedDisabled",
  fixedAndAccepted: "editor.toolbar.statusFixAndAcceptedDisabled",
};

function getVisibleStatusRows(enableReviewStatusFilters: boolean) {
  if (enableReviewStatusFilters) return BASE_STATUS_ROWS;
  return BASE_STATUS_ROWS.filter((row) => !REVIEW_STATUS_FIELDS.includes(row.field));
}

function isReviewStatusField(field: AnnotationsListStatusField, enableReviewStatusFilters: boolean): boolean {
  return !enableReviewStatusFilters && REVIEW_STATUS_FIELDS.includes(field);
}

const TYPE_FILTER_OPTIONS: { value: AnnotationsListTypeFilter; labelKey: string }[] = [
  { value: "all", labelKey: "editor.toolbar.filterAny" },
  { value: "annotation", labelKey: "editor.toolbar.annotationsOnly" },
  { value: "prediction", labelKey: "editor.toolbar.predictionsOnly" },
];

const SORT_OPTIONS: { value: AnnotationsListSortField; labelKey: string }[] = [
  { value: "createdAt", labelKey: "editor.toolbar.sortCreatedAt" },
  { value: "updatedAt", labelKey: "editor.toolbar.sortUpdatedAt" },
  { value: "name", labelKey: "editor.toolbar.sortName" },
];

// ─── Filter tooltip helpers ────────────────────────────────────────────────

function joinList(items: string[]): string {
  if (items.length === 1) return items[0];
  const separator = translate("editor.toolbar.filterListSeparator");
  const conjunction = translate("editor.toolbar.filterListConjunction");
  if (items.length === 2) return `${items[0]}${conjunction}${items[1]}`;
  return `${items.slice(0, -1).join(separator)}${conjunction}${items[items.length - 1]}`;
}

const PRE_NOUN_LABEL_KEYS: Partial<Record<AnnotationsListStatusField, string>> = {
  draft: "editor.toolbar.filterAdjDraft",
  groundTruth: "editor.toolbar.filterAdjGroundTruth",
  skipped: "editor.toolbar.filterAdjSkipped",
  accepted: "editor.toolbar.filterAdjAccepted",
  rejected: "editor.toolbar.filterAdjRejected",
  reviewed: "editor.toolbar.filterAdjReviewed",
  fixedAndAccepted: "editor.toolbar.filterAdjFixAndAccepted",
};

function buildFilterSubject(
  type: FilterState["type"],
  capabilities: AnnotationCapabilities,
  statusFiltersActive = false,
): string {
  const bothEnabled = capabilities.enableAnnotations && capabilities.enablePredictions;

  if (!bothEnabled) {
    return capabilities.enableAnnotations
      ? translate("editor.toolbar.filterSubjectAnnotations")
      : translate("editor.toolbar.filterSubjectPredictions");
  }
  if (type === "annotation") return translate("editor.toolbar.filterSubjectAnnotationsOnly");
  if (type === "prediction") return translate("editor.toolbar.filterSubjectPredictionsOnly");
  // Status filters only apply to annotations, so predictions are implicitly excluded when active
  if (statusFiltersActive) return translate("editor.toolbar.filterSubjectAnnotations");
  return translate("editor.toolbar.filterSubjectAnnotationsAndPredictions");
}

function buildFilterDescription(filter: FilterState, capabilities: AnnotationCapabilities): string {
  const { statuses } = filter;
  const enableReviewStatusFilters = capabilities.enableReviewStatusFilters === true;
  const subject = buildFilterSubject(filter.type, capabilities, hasActiveStatusFilters(statuses));

  const preNoun: string[] = [];
  const notList: string[] = [];
  let unresolvedPhrase: string | null = null;

  for (const [field, labelKey] of Object.entries(PRE_NOUN_LABEL_KEYS) as [AnnotationsListStatusField, string][]) {
    if (isReviewStatusField(field, enableReviewStatusFilters)) continue;
    const label = translate(labelKey);
    if (statuses[field] === true) preNoun.push(label);
    else if (statuses[field] === false) notList.push(label);
  }

  if (statuses.unresolvedComments === true) {
    unresolvedPhrase = translate("editor.toolbar.filterWithUnresolvedComments");
  } else if (statuses.unresolvedComments === false) {
    unresolvedPhrase = translate("editor.toolbar.filterWithoutUnresolvedComments");
  }

  let desc = "";
  if (preNoun.length > 0) {
    desc = translate("editor.toolbar.filterDescriptionPrefix", {
      modifiers: joinList(preNoun),
      subject,
    });
  } else {
    desc = subject;
  }
  if (unresolvedPhrase) desc += translate("editor.toolbar.filterDescriptionUnresolved", { phrase: unresolvedPhrase });
  if (notList.length > 0) {
    desc += translate("editor.toolbar.filterDescriptionExcluding", { items: joinList(notList) });
  }

  return desc;
}

function buildFilterTooltip(
  filter: FilterState,
  capabilities: AnnotationCapabilities,
  filteredMatchCount: number,
  totalCount: number,
): string {
  const { statuses } = filter;
  const statusFiltersActive = hasActiveStatusFilters(statuses);
  const hasActive = statusFiltersActive || filter.type !== "all";
  if (!hasActive) return translate("editor.toolbar.filterResults");

  const description = buildFilterDescription(filter, capabilities);
  let sentence = translate("editor.toolbar.filterTooltipShowing", { description });

  if (totalCount > 0) {
    sentence += translate("editor.toolbar.filterTooltipResultsCount", {
      matched: formatNumber(filteredMatchCount),
      total: formatNumber(totalCount),
    });
  }

  sentence += ".";

  if (capabilities.enablePredictions && filter.type === "all" && statusFiltersActive) {
    sentence += ` ${translate("editor.toolbar.filterPredictionsExcluded")}`;
  }

  return sentence;
}

function countActiveFilters(filter: FilterState, includeType: boolean, enableReviewStatusFilters: boolean): number {
  let count = includeType && filter.type !== "all" ? 1 : 0;
  for (const [field, value] of Object.entries(filter.statuses) as [
    AnnotationsListStatusField,
    AnnotationsListBooleanFilter,
  ][]) {
    if (isReviewStatusField(field, enableReviewStatusFilters)) continue;
    if (value !== null) count++;
  }
  return count;
}

// ──────────────────────────────────────────────────────────────────────────

interface TypeFilterControlProps {
  value: AnnotationsListTypeFilter;
  onChange: (value: AnnotationsListTypeFilter) => void;
}

function TypeFilterControl({ value, onChange }: TypeFilterControlProps) {
  const t = useT();
  const label = t("editor.toolbar.resultType");

  return (
    <Field label={label} group className={cn("annotations-list-filter").elem("typeFilter").toClassName()}>
      <SegmentedControl
        size="small"
        fullWidth
        aria-label={label}
        className={cn("annotations-list-filter").elem("typeTabsList").toClassName()}
        selectedOption={value}
        onChange={(next) => onChange(next as AnnotationsListTypeFilter)}
        options={TYPE_FILTER_OPTIONS.map((option) => ({
          value: option.value,
          label: t(option.labelKey),
          className: cn("annotations-list-filter").elem("typeTab").toClassName(),
          "data-testid": `annotations-list-filter-type-${option.value}`,
        }))}
      />
    </Field>
  );
}

interface BooleanFilterControlProps {
  value: AnnotationsListBooleanFilter;
  onChange: (value: AnnotationsListBooleanFilter) => void;
  label: string;
  testIdPrefix: string;
  disabled?: boolean;
}

const FILTER_ICON_SIZE = 12;

function BooleanFilterControl({ value, onChange, label, testIdPrefix, disabled = false }: BooleanFilterControlProps) {
  const t = useT();
  const tabValue = value === true ? "is" : value === false ? "not" : "any";

  const handleChange = (next: string) => {
    if (next === "any") onChange(null);
    else if (next === "is") onChange(value === true ? null : true);
    else onChange(value === false ? null : false);
  };
  const tab = cn("annotations-list-filter").elem("booleanTab");

  return (
    <SegmentedControl
      size="small"
      aria-label={label}
      className={cn("annotations-list-filter").elem("booleanTabsList").toClassName()}
      selectedOption={tabValue}
      onChange={handleChange}
      disabled={disabled}
      options={[
        {
          value: "any",
          "aria-label": t("editor.toolbar.filterAny"),
          label: <MinusIcon size={FILTER_ICON_SIZE} aria-hidden="true" weight="bold" />,
          className: tab.mod({ any: true }).toClassName(),
          "data-testid": `${testIdPrefix}-any`,
        },
        {
          value: "is",
          "aria-label": t("editor.toolbar.show"),
          label: <CheckIcon size={FILTER_ICON_SIZE} aria-hidden="true" weight="bold" />,
          className: tab.mod({ is: true }).toClassName(),
          "data-testid": `${testIdPrefix}-is`,
        },
        {
          value: "not",
          "aria-label": t("editor.toolbar.hide"),
          label: <XIcon size={FILTER_ICON_SIZE} aria-hidden="true" weight="bold" />,
          className: tab.mod({ not: true }).toClassName(),
          "data-testid": `${testIdPrefix}-not`,
        },
      ]}
    />
  );
}

export function AnnotationsListFilter({
  filter,
  onChange,
  capabilities,
  filteredMatchCount,
  totalCount,
  sort,
  onSortChange,
}: AnnotationsListFilterProps) {
  const t = useT();
  const setQuery = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange({ ...filter, query: e.target.value });
    },
    [filter, onChange],
  );

  const clearSearch = useCallback(() => {
    onChange({ ...filter, query: "" });
  }, [filter, onChange]);

  const [filterOpen, setFilterOpen] = useState(false);

  const clearFilters = useCallback(() => {
    onChange(DEFAULT_ANNOTATIONS_LIST_FILTER);
  }, [onChange]);

  const setType = useCallback(
    (type: AnnotationsListTypeFilter) => {
      const next: FilterState = { ...filter, type };
      if (type === "prediction") {
        next.statuses = { ...DEFAULT_ANNOTATIONS_LIST_STATUS_FILTERS };
      }
      onChange(next);
    },
    [filter, onChange],
  );

  const setStatus = useCallback(
    (field: AnnotationsListStatusField, value: AnnotationsListBooleanFilter) => {
      onChange({ ...filter, statuses: { ...filter.statuses, [field]: value } });
    },
    [filter, onChange],
  );

  const baseStatusRowsDisabled = filter.type === "prediction";
  const showTypeFilter = capabilities.enableAnnotations && capabilities.enablePredictions;
  const enableReviewStatusFilters = capabilities.enableReviewStatusFilters === true;
  const statusRows = getVisibleStatusRows(enableReviewStatusFilters);

  const filterActive = (showTypeFilter && filter.type !== "all") || hasActiveStatusFilters(filter.statuses);
  const filterCount = countActiveFilters(filter, showTypeFilter, enableReviewStatusFilters);
  const filterTooltip = buildFilterTooltip(filter, capabilities, filteredMatchCount, totalCount);

  const sortDropdownRef = useRef<DropdownRef>(null);

  const selectSort = useCallback(
    (field: AnnotationsListSortField) => {
      if (sort.field === field) {
        onSortChange({ field, direction: sort.direction === "asc" ? "desc" : "asc" });
      } else {
        onSortChange({ field, direction: sort.direction });
      }
      sortDropdownRef.current?.close();
    },
    [onSortChange, sort.direction, sort.field],
  );

  const currentSortLabel = t(
    SORT_OPTIONS.find((o) => o.value === sort.field)?.labelKey ?? "editor.toolbar.sortCreatedAt",
  );
  const SortDirectionIcon = sort.direction === "asc" ? SortAscendingIcon : SortDescendingIcon;
  const sortDirectionLabel =
    sort.direction === "asc" ? t("editor.toolbar.sortAscending") : t("editor.toolbar.sortDescending");

  const predictionsExcludedNote =
    capabilities.enablePredictions && filterActive && filter.type === "all" && hasActiveStatusFilters(filter.statuses)
      ? ` ${t("editor.toolbar.filterPredictionsExcluded")}`
      : "";

  return (
    <div className={cn("annotations-list-filter").toClassName()}>
      <div className={cn("annotations-list-filter").elem("row").toClassName()}>
        <div className={cn("annotations-list-filter").elem("search").toClassName()}>
          <MagnifyingGlassIcon size={ICON_SIZE} aria-hidden="true" />
          <input
            type="text"
            value={filter.query}
            onChange={setQuery}
            placeholder={t("editor.toolbar.searchPlaceholder")}
            aria-label={
              capabilities.enablePredictions
                ? t("editor.toolbar.searchAnnotationsAndPredictions")
                : t("editor.toolbar.searchAnnotations")
            }
            data-testid="annotations-list-filter-search"
            className={cn("annotations-list-filter").elem("searchInput").toClassName()}
          />
          {filter.query.length > 0 && (
            <Button
              type="button"
              variant="neutral"
              look="ghost"
              size="smaller"
              onClick={clearSearch}
              aria-label={t("editor.toolbar.clearSearch")}
              tooltip={t("editor.toolbar.clearSearch")}
              data-testid="annotations-list-filter-search-clear"
              className={cn("annotations-list-filter").elem("clearBtn").toClassName()}
              leading={<XIcon size={12} />}
            />
          )}
        </div>

        <Popover.Root open={filterOpen} onOpenChange={setFilterOpen}>
          <Tooltip title={filterTooltip} disabled={filterOpen}>
            <div className={cn("annotations-list-filter").elem("filterBtnWrapper").toClassName()}>
              <Popover.Trigger asChild>
                <Button
                  type="button"
                  variant="neutral"
                  look="ghost"
                  size="smaller"
                  aria-haspopup="dialog"
                  aria-expanded={filterOpen}
                  aria-label={filterTooltip}
                  data-testid="annotations-list-filter-toggle"
                  className={cn("annotations-list-filter")
                    .elem("popoverBtn")
                    .mod({ active: filterActive })
                    .toClassName()}
                  leading={<FunnelSimpleIcon size={ICON_SIZE} weight="bold" />}
                />
              </Popover.Trigger>
              {filterCount > 0 && (
                <Badge
                  look="solid"
                  size="small"
                  className={`${cn("annotations-list-filter").elem("filterBadge").toClassName()} !bg-primary-surface !text-primary-surface-content`}
                  aria-label={t("editor.toolbar.activeFilterCount", { count: filterCount })}
                >
                  {filterCount}
                </Badge>
              )}
            </div>
          </Tooltip>
          <Popover.Content
            side="right"
            align="start"
            sideOffset={4}
            avoidCollisions={false}
            className={cn("annotations-list-filter").elem("filterPopover").toClassName()}
            aria-label={t("editor.toolbar.filterOptions")}
            data-testid="annotations-list-filter-popover"
          >
            {showTypeFilter && <TypeFilterControl value={filter.type} onChange={setType} />}
            <div
              className={cn("annotations-list-filter").elem("statuses").toClassName()}
              role="group"
              aria-label={t("editor.toolbar.filterByStatus")}
            >
              <div className={cn("annotations-list-filter").elem("statusHeader").toClassName()} aria-hidden="true">
                <span className={cn("annotations-list-filter").elem("statusHeaderSpacer").toClassName()} />
                <div className={cn("annotations-list-filter").elem("statusHeaderCols").toClassName()}>
                  <span className={cn("annotations-list-filter").elem("statusHeaderCol").toClassName()}>
                    {t("editor.toolbar.filterAny")}
                  </span>
                  <span className={cn("annotations-list-filter").elem("statusHeaderCol").toClassName()}>
                    {t("editor.toolbar.show")}
                  </span>
                  <span className={cn("annotations-list-filter").elem("statusHeaderCol").toClassName()}>
                    {t("editor.toolbar.hide")}
                  </span>
                </div>
              </div>
              {statusRows.map((row) => {
                const disabled = baseStatusRowsDisabled;
                const disabledTooltipKey = disabled ? STATUS_DISABLED_TOOLTIP_KEYS[row.field] : undefined;
                const disabledTooltip = disabledTooltipKey ? t(disabledTooltipKey) : undefined;
                const rowLabel = t(row.labelKey);
                return (
                  <Tooltip key={row.field} title={disabledTooltip} disabled={!disabledTooltip}>
                    <div
                      className={cn("annotations-list-filter").elem("statusRow").mod({ disabled }).toClassName()}
                      aria-disabled={disabled}
                    >
                      <span
                        className={cn("annotations-list-filter").elem("statusLabel").mod({ disabled }).toClassName()}
                      >
                        {rowLabel}
                      </span>
                      <BooleanFilterControl
                        value={filter.statuses[row.field] ?? null}
                        onChange={(value) => setStatus(row.field, value)}
                        label={rowLabel}
                        testIdPrefix={`annotations-list-filter-status-${row.field}`}
                        disabled={disabled}
                      />
                    </div>
                  </Tooltip>
                );
              })}
            </div>
            <div className={cn("annotations-list-filter").elem("popoverFooter").toClassName()}>
              <Message
                variant={filterActive && filteredMatchCount === 0 ? "warning" : "primary"}
                size="small"
                className={filterActive && filteredMatchCount === 0 ? undefined : "!text-neutral-content-subtler"}
              >
                {filterActive && filteredMatchCount === 0
                  ? `${t("editor.toolbar.filterNoResults", {
                      description: buildFilterDescription(filter, capabilities),
                      total: formatNumber(totalCount),
                    })}${predictionsExcludedNote}`
                  : filterActive
                    ? filterTooltip
                    : t("editor.toolbar.filterShowingAll", {
                        subject: buildFilterSubject("all", capabilities),
                      })}
              </Message>
              <Button
                type="button"
                variant="negative"
                look="outlined"
                size="small"
                onClick={clearFilters}
                disabled={!isFilterActive(filter)}
                className={cn("annotations-list-filter").elem("clearFiltersBtn").toClassName()}
                data-testid="annotations-list-filter-clear"
              >
                {t("editor.toolbar.clearFilters")}
              </Button>
            </div>
          </Popover.Content>
        </Popover.Root>

        <Dropdown.Trigger
          content={
            <div
              role="listbox"
              aria-label={t("editor.toolbar.sortOptions")}
              data-testid="annotations-list-sort-popover"
              className="p-tight flex flex-col gap-tighter"
            >
              {SORT_OPTIONS.map((opt) => {
                const isSelected = sort.field === opt.value;
                const TrailingIcon = isSelected ? (sort.direction === "asc" ? ArrowUpIcon : ArrowDownIcon) : null;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => selectSort(opt.value)}
                    data-testid={`annotations-list-sort-${opt.value}`}
                    className={`flex items-center gap-tight w-full text-left px-tight py-tight text-body-small rounded-smaller whitespace-nowrap cursor-pointer outline-none transition-colors duration-150 ease-out border-none font-[inherit] focus-visible:bg-primary-emphasis-subtle ${isSelected ? "bg-primary-emphasis text-primary-content font-medium hover:bg-primary-emphasis" : "text-neutral-content-subtle hover:bg-primary-emphasis-subtle"}`}
                  >
                    {t(opt.labelKey)}
                    {TrailingIcon && <TrailingIcon size={ICON_SIZE} className="ml-auto shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          }
          dropdown={sortDropdownRef}
          alignment="bottom-right"
        >
          <div className={cn("annotations-list-filter").elem("sortBtnWrapper").toClassName()}>
            <Button
              type="button"
              variant="neutral"
              look="ghost"
              size="smaller"
              aria-haspopup="listbox"
              aria-label={t("editor.toolbar.sortByAria", {
                label: currentSortLabel,
                direction: sortDirectionLabel,
              })}
              data-testid="annotations-list-sort-toggle"
              className={cn("annotations-list-filter").elem("popoverBtn").toClassName()}
              leading={<SortDirectionIcon size={ICON_SIZE} weight="bold" />}
            />
          </div>
        </Dropdown.Trigger>
      </div>
    </div>
  );
}
