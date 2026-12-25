import { formatDate, useT } from "@humansignal/core";
import { ArrowSquareOutIcon, PencilSimpleIcon, WebhooksLogoIcon, XIcon } from "@humansignal/icons";
import { Button, Card, ConfirmDialog, EmptyState, Typography, Toggle } from "@humansignal/ui";
import clsx from "clsx";
import { useCallback, useState } from "react";
import { useAPI } from "../../providers/ApiProvider";
import { ABILITY, useAuth } from "@humansignal/core/providers/AuthProvider";

const WebhookListItem = ({ webhook, onSelectActive, onActiveChange, onDelete, canChangeWebhooks }) => {
  const t = useT();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  return (
    <li
      className={clsx(
        "flex justify-between items-center p-tight text-base border border-neutral-border rounded-lg group",
        canChangeWebhooks && "hover:bg-neutral-surface",
      )}
    >
      <div>
        <div className="flex items-center">
          <div>
            <Toggle
              name={String(webhook.id)}
              checked={webhook.is_active}
              aria-label={t("settings.webhooks.isActiveAria")}
              onChange={onActiveChange}
              disabled={!canChangeWebhooks}
            />
          </div>
          <div
            className={clsx(
              "max-w-[370px] overflow-hidden text-ellipsis font-medium ml-tight",
              canChangeWebhooks && "cursor-pointer",
            )}
            onClick={canChangeWebhooks ? () => onSelectActive(webhook.id) : undefined}
          >
            {webhook.url}
          </div>
        </div>
        <div className="text-neutral-content-subtler text-sm mt-tighter">
          {t("settings.webhooks.created")}{" "}
          {formatDate(new Date(webhook.created_at), {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>
      {canChangeWebhooks && (
        <div className="hidden group-hover:flex gap-tight">
          <Button
            variant="primary"
            look="outlined"
            onClick={() => onSelectActive(webhook.id)}
            icon={<PencilSimpleIcon size={16} weight="bold" />}
          >
            {t("settings.webhooks.edit")}
          </Button>
          <Button
            variant="negative"
            look="outlined"
            onClick={() => setConfirmDeleteOpen(true)}
            icon={<XIcon size={16} weight="bold" />}
          >
            {t("settings.webhooks.delete")}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={t("settings.webhooks.deleteTitle")}
        okText={t("settings.webhooks.deleteWebhook")}
        buttonLook="negative"
        onOk={onDelete}
        dataTestId="webhook-delete-modal"
      >
        {t("settings.webhooks.deleteConfirm")}
      </ConfirmDialog>
    </li>
  );
};

const WebhookList = ({ onSelectActive, onAddWebhook, webhooks, fetchWebhooks }) => {
  const t = useT();
  const api = useAPI();
  const { permissions } = useAuth();
  const canChangeWebhooks = permissions.can(ABILITY.can_change_webhooks);

  if (webhooks === null) return <></>;

  const onActiveChange = useCallback(async (event) => {
    const value = event.target.checked;

    await api.callApi("updateWebhook", {
      params: {
        pk: event.target.name,
      },
      body: {
        is_active: value,
      },
    });
    await fetchWebhooks();
  }, []);

  return (
    <>
      <header className="mb-base">
        <Typography variant="headline" size="medium" className="mb-tight">
          {t("settings.webhooks.title")}
        </Typography>
        {webhooks.length > 0 && (
          <Typography size="small" className="text-neutral-content-subtler">
            {t("settings.webhooks.description", { appName: "Label Studio" })}
          </Typography>
        )}
      </header>
      <div className="w-full">
        {webhooks.length === 0 ? (
          <Card size="compact" title="" className="bg-primary-background border-primary-border-subtler p-base">
            <EmptyState
              size="medium"
              variant="primary"
              icon={<WebhooksLogoIcon weight="bold" />}
              title={t("settings.webhooks.emptyTitle")}
              description={t("settings.webhooks.emptyDesc")}
              actions={
                canChangeWebhooks ? (
                  <Button variant="primary" look="filled" onClick={onAddWebhook}>
                    {t("settings.webhooks.addWebhook")}
                  </Button>
                ) : (
                  <Typography variant="body" size="small">
                    {t("settings.webhooks.contactAdmin")}
                  </Typography>
                )
              }
              footer={
                !window.APP_SETTINGS.whitelabel_is_active && (
                  <Typography variant="label" size="small" className="text-primary-link">
                    <a
                      href="https://docs.humansignal.com/guide/webhooks.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-tighter hover:underline"
                      aria-label={t("settings.webhooks.learnMoreAria")}
                    >
                      {t("settings.webhooks.learnMore")}
                      <ArrowSquareOutIcon size={16} weight="bold" />
                    </a>
                  </Typography>
                )
              }
            />
          </Card>
        ) : (
          <ul className="space-y-base mt-wide">
            {webhooks.map((obj) => (
              <WebhookListItem
                key={obj.id}
                webhook={obj}
                onSelectActive={onSelectActive}
                onActiveChange={onActiveChange}
                onDelete={async () => {
                  await api.callApi("deleteWebhook", {
                    params: { pk: obj.id },
                  });
                  await fetchWebhooks();
                }}
                canChangeWebhooks={canChangeWebhooks}
              />
            ))}
          </ul>
        )}
      </div>
      {webhooks.length > 0 && canChangeWebhooks && (
        <div className="flex justify-end w-full mt-base">
          <Button variant="primary" look="filled" onClick={onAddWebhook}>
            {t("settings.webhooks.addWebhook")}
          </Button>
        </div>
      )}
    </>
  );
};

export default WebhookList;
