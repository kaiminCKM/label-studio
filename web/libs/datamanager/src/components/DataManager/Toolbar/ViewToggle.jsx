import { inject, observer } from "mobx-react";
import { SquaresFourIcon, ListIcon } from "@humansignal/icons";
import { SegmentedControl, Tooltip } from "@humansignal/ui";
import { useT } from "@humansignal/core";

const viewInjector = inject(({ store }) => ({
  view: store.currentView,
}));

export const ViewToggle = viewInjector(
  observer(({ view, size }) => {
    const tr = useT();
    const isLocked = view?.isLockedByManager;

    const control = (
      <SegmentedControl
        size={size}
        aria-label={tr("datamanager.toolbar.view")}
        data-testid="dm-view-toggle"
        selectedOption={view.type}
        onChange={(type) => view.setType(type)}
        disabled={isLocked}
        options={[
          {
            value: "list",
            label: <ListIcon weight="bold" />,
            tooltip: isLocked ? undefined : tr("datamanager.toolbar.listView"),
            "aria-label": tr("datamanager.toolbar.switchToList"),
          },
          {
            value: "grid",
            label: <SquaresFourIcon weight="bold" />,
            tooltip: isLocked ? undefined : tr("datamanager.toolbar.gridView"),
            "aria-label": tr("datamanager.toolbar.switchToGrid"),
          },
        ]}
      />
    );

    // Disabled buttons ignore hover, so the lock reason sits on a wrapper.
    return isLocked ? (
      <Tooltip title={view?.lockedUpdateMessage}>
        <div>{control}</div>
      </Tooltip>
    ) : (
      control
    );
  }),
);
