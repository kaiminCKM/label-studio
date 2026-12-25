import { useMemo } from "react";
import { Menu } from "../Menu/Menu";
import { t, useT } from "@humansignal/core";

const lockedActionTooltip = (action) => t("datamanager.tabs.unlockBefore", { action });

export const TabsMenu = ({
  onClick,
  editable = true,
  closable = true,
  clonable = true,
  lockable = false,
  locked = false,
  virtual = false,
}) => {
  const tr = useT();
  const items = useMemo(
    () => [
      {
        key: "edit",
        title: t("datamanager.tabs.rename"),
        visible: editable && !virtual,
        disabled: locked,
        tooltip: locked ? lockedActionTooltip(t("datamanager.tabs.actionRenaming")) : undefined,
        action: () => onClick("edit"),
      },
      {
        key: "duplicate",
        title: t("datamanager.tabs.duplicate"),
        visible: !virtual && clonable,
        action: () => onClick("duplicate"),
        willLeave: true,
      },
      {
        key: "lock",
        title: locked ? t("datamanager.tabs.unlock") : t("datamanager.tabs.lock"),
        visible: lockable && !virtual,
        action: () => onClick("lock"),
        willLeave: true,
      },
      {
        key: "save",
        title: t("datamanager.tabs.save"),
        visible: virtual,
        action: () => onClick("save"),
        willLeave: true,
      },
    ],
    [editable, clonable, lockable, locked, virtual, onClick, tr],
  );

  const showDivider = useMemo(() => closable && items.some(({ visible }) => visible), [closable, items]);

  return (
    <Menu size="medium" onClick={(e) => e.domEvent.stopPropagation()}>
      {items.map((item) =>
        item.visible ? (
          <Menu.Item
            key={item.key}
            onClick={() => !item.disabled && item.action()}
            disabled={item.disabled}
            tooltip={item.tooltip}
            data-leave={item.willLeave}
          >
            {item.title}
          </Menu.Item>
        ) : null,
      )}

      {closable ? (
        <>
          {showDivider && <Menu.Divider />}
          <Menu.Item
            onClick={() => !locked && onClick("close")}
            disabled={locked}
            tooltip={locked ? lockedActionTooltip(t("datamanager.tabs.actionClosing")) : undefined}
            data-leave
          >
            {t("datamanager.tabs.close")}
          </Menu.Item>
        </>
      ) : null}
    </Menu>
  );
};
