import { inject } from "mobx-react";
import { XIcon } from "@humansignal/icons";
import { cn } from "../../../utils/bem";
import { Button, Typography } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { Filters } from "../Filters";
import { FILTER_CHROME_ICON_SIZE } from "../FilterLine/FilterLine";
import "./FilterSidebar.prefix.css";

const sidebarInjector = inject(({ store }) => {
  const viewsStore = store.viewsStore;

  return {
    viewsStore,
    sidebarEnabled: viewsStore?.sidebarEnabled,
    sidebarVisible: viewsStore?.sidebarVisible,
  };
});

export const FiltersSidebar = sidebarInjector(({ viewsStore, sidebarEnabled, sidebarVisible }) => {
  const t = useT();

  return sidebarEnabled && sidebarVisible ? (
    <div className={cn("filters-sidebar").toClassName()}>
      <div className={cn("filters-sidebar").elem("header").toClassName()}>
        <Typography as="h2" variant="title" size="medium" className={cn("filters-sidebar").elem("title").toClassName()}>
          {t("datamanager.filter.filters")}
        </Typography>
        <Button
          look="ghost"
          size="small"
          className="!p-0"
          onClick={() => viewsStore.collapseFilters()}
          tooltip={t("datamanager.filter.closeFilters")}
          aria-label={t("datamanager.filter.closeFilters")}
          data-testid="filters-unpin-sidebar"
          leading={<XIcon size={FILTER_CHROME_ICON_SIZE} aria-hidden="true" />}
        />
      </div>
      <Filters sidebar={true} />
    </div>
  ) : null;
});
FiltersSidebar.displayName = "FiltersSidebar";
