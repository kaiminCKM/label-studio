import { useState } from "react";
import { inject, observer } from "mobx-react";
import { FF_PROJECT_DM_COLUMN_DEFAULTS, isActive } from "@humansignal/core/lib/utils/feature-flags";
import { ConfirmDialog, Button } from "@humansignal/ui";
import {
  captureExploreDefaultsFromTab,
  currentUserIsManagingDmRole,
} from "../../../stores/Tabs/project_column_defaults";
import { useSDK } from "../../../providers/SDKProvider";
import { useT } from "@humansignal/core";

const MANAGE_DEFAULTS_EVENT = "dataManagerSettingsClicked";
export const SAVE_AS_DEFAULT_EVENT = "saveColumnsAsProjectDefault";

const injector = inject(({ store }) => {
  const view = store?.currentView;
  return {
    view,
    locked: !!view?.isLockedByManager,
    enabled: isActive(FF_PROJECT_DM_COLUMN_DEFAULTS),
  };
});

/**
 * Columns dropdown footer — Reset, Manage Defaults, and Save as Default (FIT-2846 / FIT-2847).
 * Reset (left) restores soft project defaults for the current tab only.
 * Save as Default (right) captures the current tab layout into the project explore soft default (Managers+).
 * Hidden when the feature flag is off, or when the user is Annotator/Reviewer (FIT-2991).
 * Save / Manage Defaults only when the host registered handlers.
 */
export const ResetColumnsButton = injector(
  observer(({ view, locked, enabled, enableSaveAsDefault = false, onRequestConfirm }) => {
    const t = useT();
    const [pendingConfirm, setPendingConfirm] = useState(null);
    const sdk = useSDK();
    if (!enabled || !currentUserIsManagingDmRole()) return null;

    const canManageDefaults = Boolean(sdk?.hasHandler?.(MANAGE_DEFAULTS_EVENT));
    const canSaveAsDefault = Boolean(enableSaveAsDefault && sdk?.hasHandler?.(SAVE_AS_DEFAULT_EVENT));

    const confirmResetTab = () => {
      if (locked || !view) return;
      const config = {
        title: t("datamanager.toolbar.resetTabDialogTitle"),
        children: t("datamanager.toolbar.resetTabDialogBody"),
        okText: t("datamanager.toolbar.reset"),
        cancelText: t("common.cancel"),
        buttonLook: "negative",
        onOk() {
          view?.resetColumnsToProjectDefaults();
        },
      };
      if (onRequestConfirm) {
        onRequestConfirm(config);
      } else {
        setPendingConfirm(config);
      }
    };

    const confirmSaveAsDefault = () => {
      if (locked || !view || !canSaveAsDefault) return;
      const config = {
        title: t("datamanager.toolbar.saveAsDefaultTitle"),
        children: t("datamanager.toolbar.saveAsDefaultDialogBody"),
        okText: t("datamanager.toolbar.saveAsDefault"),
        cancelText: t("common.cancel"),
        onOk() {
          return sdk.invoke(SAVE_AS_DEFAULT_EVENT, captureExploreDefaultsFromTab(view));
        },
      };
      if (onRequestConfirm) {
        onRequestConfirm(config);
      } else {
        setPendingConfirm(config);
      }
    };

    return (
      <div className="flex w-full items-center gap-tight">
        <Button
          size="small"
          look="outlined"
          variant="negative"
          className="flex-1"
          disabled={locked || !view}
          aria-disabled={locked || !view || undefined}
          aria-label={t("datamanager.toolbar.reset")}
          data-testid="dm-reset-columns"
          title={locked ? t("datamanager.toolbar.tabLockedReset") : t("datamanager.toolbar.resetTabTitle")}
          onClick={confirmResetTab}
        >
          {t("datamanager.toolbar.reset")}
        </Button>
        {canManageDefaults ? (
          <Button
            size="small"
            look="outlined"
            variant="neutral"
            className="flex-1"
            aria-label={t("datamanager.toolbar.manageDefaults")}
            data-testid="dm-manage-defaults"
            title={t("datamanager.toolbar.manageDefaultsTitle")}
            onClick={() => sdk.invoke(MANAGE_DEFAULTS_EVENT)}
          >
            {t("datamanager.toolbar.manageDefaults")}
          </Button>
        ) : null}
        {canSaveAsDefault ? (
          <Button
            size="small"
            look="outlined"
            variant="primary"
            className="flex-1"
            disabled={locked || !view}
            aria-disabled={locked || !view || undefined}
            aria-label={t("datamanager.toolbar.saveAsDefault")}
            data-testid="dm-save-as-default"
            title={locked ? t("datamanager.toolbar.tabLockedSave") : t("datamanager.toolbar.saveTabAsDefaultTitle")}
            onClick={confirmSaveAsDefault}
          >
            {t("datamanager.toolbar.saveAsDefault")}
          </Button>
        ) : null}
        {!onRequestConfirm && (
          <ConfirmDialog
            {...pendingConfirm}
            open={pendingConfirm !== null}
            onOpenChange={(open) => {
              if (!open) setPendingConfirm(null);
            }}
          />
        )}
      </div>
    );
  }),
);
