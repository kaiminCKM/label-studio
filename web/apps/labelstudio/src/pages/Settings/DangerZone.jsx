import { useEffect, useMemo, useRef, useState } from "react";
import { useHistory } from "react-router";
import { Button, Card, Input, ModalWindow, Spinner, Typography, useToast } from "@humansignal/ui";
import { useUpdatePageTitle, createTitleFromSegments, t, useT } from "@humansignal/core";
import { Space } from "../../components/Space/Space";
import { useAPI } from "../../providers/ApiProvider";
import { useProject } from "../../providers/ProjectProvider";
import { cn } from "../../utils/bem";

export const DangerZone = () => {
  const t = useT();
  const { project } = useProject();
  const api = useAPI();
  const history = useHistory();
  const toast = useToast();
  const [processing, setProcessing] = useState(null);

  useUpdatePageTitle(createTitleFromSegments([project?.title, t("settings.dangerZone.title")]));

  const [danger, setDanger] = useState(null);

  const handleOnClick = (type) => () => {
    const actionConfig = {
      reset_cache: {
        title: t("settings.dangerZone.resetCache"),
        message: (
          <>
            {t("settings.dangerZone.confirm.resetCache.prefix")}
            <strong>{project.title}</strong>
            {t("settings.dangerZone.confirm.messageSuffix")}
          </>
        ),
        requiredWord: "cache",
        buttonText: t("settings.dangerZone.resetCache"),
      },
      tabs: {
        title: t("settings.dangerZone.dropTabs"),
        message: (
          <>
            {t("settings.dangerZone.confirm.tabs.prefix")}
            <strong>{project.title}</strong>
            {t("settings.dangerZone.confirm.messageSuffix")}
          </>
        ),
        requiredWord: "tabs",
        buttonText: t("settings.dangerZone.dropTabs"),
      },
      project: {
        title: t("settings.dangerZone.deleteProject"),
        message: (
          <>
            {t("settings.dangerZone.confirm.project.prefix")}
            <strong>{project.title}</strong>
            {t("settings.dangerZone.confirm.messageSuffix")}
          </>
        ),
        requiredWord: "delete",
        buttonText: t("settings.dangerZone.deleteProject"),
      },
    };

    const config = actionConfig[type];

    if (!config) {
      return;
    }

    setDanger({
      ...config,
      onConfirm: async () => {
        setProcessing(type);
        try {
          if (type === "reset_cache") {
            await api.callApi("projectResetCache", {
              params: {
                pk: project.id,
              },
            });
            toast.show({ message: t("settings.dangerZone.toast.cacheReset") });
          } else if (type === "tabs") {
            await api.callApi("deleteTabs", {
              body: {
                project: project.id,
              },
            });
            toast.show({ message: t("settings.dangerZone.toast.tabsDropped") });
          } else if (type === "project") {
            await api.callApi("deleteProject", {
              params: {
                pk: project.id,
              },
            });
            toast.show({ message: t("settings.dangerZone.toast.projectDeleted") });
            history.replace("/projects");
          }
        } catch (error) {
          toast.show({ message: t("settings.dangerZone.toast.error", { message: error.message }), type: "error" });
        } finally {
          setProcessing(null);
        }
      },
    });
  };

  const buttons = useMemo(
    () => [
      {
        type: "annotations",
        disabled: true, //&& !project.total_annotations_number,
        label: t("settings.dangerZone.deleteAnnotations", { count: project.total_annotations_number }),
      },
      {
        type: "tasks",
        disabled: true, //&& !project.task_number,
        label: t("settings.dangerZone.deleteTasks", { count: project.task_number }),
      },
      {
        type: "predictions",
        disabled: true, //&& !project.total_predictions_number,
        label: t("settings.dangerZone.deletePredictions", { count: project.total_predictions_number }),
      },
      {
        type: "reset_cache",
        help: t("settings.dangerZone.resetCacheHelp"),
        label: t("settings.dangerZone.resetCache"),
      },
      {
        type: "tabs",
        help: t("settings.dangerZone.dropTabsHelp"),
        label: t("settings.dangerZone.dropTabs"),
      },
      {
        type: "project",
        help: t("settings.dangerZone.deleteProjectHelp"),
        label: t("settings.dangerZone.deleteProject"),
      },
    ],
    [project, t],
  );

  return (
    <div className={cn("simple-settings").toClassName()}>
      <Typography variant="headline" size="medium" className="mb-tighter">
        {t("settings.dangerZone.title")}
      </Typography>
      <Typography variant="body" size="medium" className="text-neutral-content-subtler mb-base">
        {t("settings.dangerZone.description")}
      </Typography>

      {project.id ? (
        <div className="mt-base flex w-full max-w-[40rem] flex-col gap-wide">
          {buttons.map((btn) => {
            const waiting = processing === btn.type;
            const disabled = btn.disabled || (processing && !waiting);

            return (
              btn.disabled !== true && (
                <Card key={btn.type}>
                  <Card.Content className="flex flex-col items-start gap-tight">
                    <Typography variant="title" size="large">
                      {btn.label}
                    </Typography>
                    {btn.help && (
                      <Typography variant="body" size="small" className="text-neutral-content-subtler">
                        {btn.help}
                      </Typography>
                    )}
                    <Button
                      variant="negative"
                      look="outlined"
                      disabled={disabled}
                      waiting={waiting}
                      onClick={handleOnClick(btn.type)}
                      className="mt-tight"
                    >
                      {btn.label}
                    </Button>
                  </Card.Content>
                </Card>
              )
            );
          })}
        </div>
      ) : (
        <div className="mt-wider flex justify-center">
          <Spinner />
        </div>
      )}
      <DangerConfirmDialog config={danger} onClose={() => setDanger(null)} />
    </div>
  );
};

/** Asks for a typed confirmation word before a destructive project action. */
const DangerConfirmDialog = ({ config, onClose }) => {
  const t = useT();
  const [inputValue, setInputValue] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = useRef(config);
  if (config) shown.current = config;
  const { title, message, requiredWord = "", buttonText, onConfirm } = shown.current ?? {};
  const isValid =
    process.env.NODE_ENV === "development" || inputValue.trim().toLowerCase() === requiredWord.toLowerCase();

  useEffect(() => {
    if (config) setInputValue("");
  }, [config]);

  return (
    <ModalWindow
      open={config !== null}
      onOpenChange={() => {}}
      title={title}
      size="medium"
      showCloseButton={false}
      closeOnScrimClick={false}
      dataTestId="danger-zone-confirm-modal"
      footer={
        <Space align="end">
          <Button variant="neutral" look="outlined" onClick={onClose} data-testid="danger-zone-cancel-button">
            {t("settings.dangerZone.cancel")}
          </Button>
          <Button
            variant="negative"
            disabled={!isValid || busy}
            waiting={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
              onClose();
            }}
            data-testid="danger-zone-confirm-button"
          >
            {buttonText}
          </Button>
        </Space>
      }
    >
      <Typography variant="body" size="medium" className="mb-tight">
        {message}
      </Typography>
      <Input
        label={t("settings.dangerZone.confirm.inputLabel", { word: requiredWord })}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        autoFocus
        data-testid="danger-zone-confirmation-input"
        autoComplete="off"
      />
    </ModalWindow>
  );
};

DangerZone.title = () => t("settings.menu.dangerZone");
DangerZone.path = "/danger-zone";
