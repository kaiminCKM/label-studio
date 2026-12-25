import { useState } from "react";
import { formatDate, useT } from "@humansignal/core";
import { Button, CodeBlock, Space, Tooltip, ModalWindow, Typography } from "@humansignal/ui";
import { IconFileCopy } from "@humansignal/icons";
import { DescriptionList } from "../../../components/DescriptionList/DescriptionList";
import { Oneof } from "../../../components/Oneof/Oneof";
import { getLastTraceback } from "../../../utils/helpers";
import { useCopyText } from "@humansignal/core";

// Component to handle copy functionality within the modal
const STATUS_KEYS = {
  Initialized: "settings.storage.status.initialized",
  Queued: "settings.storage.status.queued",
  "In progress": "settings.storage.status.inProgress",
  Failed: "settings.storage.status.failed",
  "Completed with errors": "settings.storage.status.completedWithErrors",
  Completed: "settings.storage.status.completed",
};

const STATUS_HELP_KEYS = [
  "settings.storage.statusHelp.initialized",
  "settings.storage.statusHelp.queued",
  "settings.storage.statusHelp.inProgress",
  "settings.storage.statusHelp.failed",
  "settings.storage.statusHelp.completedWithErrors",
  "settings.storage.statusHelp.completed",
];

const CopyButton = ({ msg }) => {
  const t = useT();
  const [copyText, copied] = useCopyText({ defaultText: msg });

  return (
    <Button variant="neutral" icon={<IconFileCopy />} onClick={() => copyText()} disabled={copied} className="w-[7rem]">
      {t(copied ? "settings.storage.copied" : "settings.storage.copy")}
    </Button>
  );
};

// FIT-3893: lead with the plain-language reason the backend stores in storage.meta.error_message; the raw log stays
// one click away for support and admins.
const SyncErrorBody = ({ message, log, codeClassName }) => {
  const t = useT();
  const [showDetails, setShowDetails] = useState(false);
  if (!message) return <CodeBlock code={log} variant="negative" className={codeClassName} />;
  return (
    <div className="flex flex-col gap-base">
      <Typography data-testid="storage-sync-error-message">{message}</Typography>
      <div>
        <Button size="small" look="outlined" aria-expanded={showDetails} onClick={() => setShowDetails((v) => !v)}>
          {t(showDetails ? "settings.storage.hideTechnicalDetails" : "settings.storage.showTechnicalDetails")}
        </Button>
      </div>
      {showDetails && <CodeBlock code={log} variant="negative" className={codeClassName} />}
    </div>
  );
};

export const StorageSummary = ({ target, storage, className, storageTypes = [] }) => {
  const t = useT();
  const storageStatus = storage.status.replace(/_/g, " ").replace(/(^\w)/, (match) => match.toUpperCase());
  const statusLabel = STATUS_KEYS[storageStatus] ? t(STATUS_KEYS[storageStatus]) : storageStatus;
  const last_sync_count = storage.last_sync_count ? storage.last_sync_count : 0;

  const tasks_existed =
    typeof storage.meta?.tasks_existed !== "undefined" && storage.meta?.tasks_existed !== null
      ? storage.meta.tasks_existed
      : 0;
  const total_annotations =
    typeof storage.meta?.total_annotations !== "undefined" && storage.meta?.total_annotations !== null
      ? storage.meta.total_annotations
      : 0;

  // help text for tasks and annotations
  const tasks_added_help = t("settings.storage.tasksAddedHelp", { count: last_sync_count });
  const tasks_total_help = [
    t("settings.storage.tasksTotalHelp.alreadySynced", { count: tasks_existed }),
    t("settings.storage.tasksTotalHelp.added", { count: tasks_existed + last_sync_count }),
  ].join("\n");
  const annotations_help = t("settings.storage.annotationsHelp", { count: last_sync_count });
  const total_annotations_help =
    typeof storage.meta?.total_annotations !== "undefined"
      ? t("settings.storage.totalAnnotationsHelp", { count: storage.meta.total_annotations })
      : "";

  const [errorLog, setErrorLog] = useState(null);

  const handleButtonClick = () => {
    const msg =
      `Error logs for ${target === "export" ? "export " : ""}${storage.type} ` +
      `storage ${storage.id} in project ${storage.project} and job ${storage.last_sync_job}:\n\n` +
      `${getLastTraceback(storage.traceback)}\n\n` +
      `meta = ${JSON.stringify(storage.meta)}\n`;

    setErrorLog(msg);
  };

  return (
    <div className={className}>
      <DescriptionList>
        <DescriptionList.Item term={t("settings.storage.type")}>
          {(storageTypes ?? []).find((s) => s.name === storage.type)?.title ?? storage.type}
        </DescriptionList.Item>

        <Oneof value={storage.type}>
          <SummaryS3 case={["s3", "s3s"]} storage={storage} />
          <GSCStorage case="gcs" storage={storage} />
          <AzureStorage case="azure" storage={storage} />
          <RedisStorage case="redis" storage={storage} />
          <LocalStorage case="localfiles" storage={storage} />
        </Oneof>

        <DescriptionList.Item
          term={t("settings.storage.status")}
          help={STATUS_HELP_KEYS.map((key) => t(key)).join("\n")}
        >
          {storageStatus === "Failed" || storageStatus === "Completed with errors" ? (
            <span
              className="cursor-pointer border-b border-dashed border-negative-border-subtle text-negative-content"
              onClick={handleButtonClick}
            >
              {statusLabel} {t("settings.storage.viewLogs")}
            </span>
          ) : (
            statusLabel
          )}
        </DescriptionList.Item>

        {target === "export" ? (
          <DescriptionList.Item
            term={t("settings.storage.annotations")}
            help={`${annotations_help}\n${total_annotations_help}`}
          >
            <Tooltip title={annotations_help}>
              <span>{last_sync_count}</span>
            </Tooltip>
            <Tooltip title={total_annotations_help}>
              <span> ({t("settings.storage.total", { count: total_annotations })})</span>
            </Tooltip>
          </DescriptionList.Item>
        ) : (
          <DescriptionList.Item term={t("settings.storage.tasks")} help={`${tasks_added_help}\n${tasks_total_help}`}>
            <Tooltip title={`${tasks_added_help}\n${tasks_total_help}`} style={{ whiteSpace: "pre-wrap" }}>
              <span>{last_sync_count + tasks_existed}</span>
            </Tooltip>
            <Tooltip title={tasks_added_help}>
              <span> ({t("settings.storage.new", { count: last_sync_count })})</span>
            </Tooltip>
          </DescriptionList.Item>
        )}

        <DescriptionList.Item term={t("settings.storage.lastSync")}>
          {storage.last_sync
            ? formatDate(new Date(storage.last_sync), {
                year: "numeric",
                month: "long",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })
            : t("settings.storage.notSyncedYet")}
        </DescriptionList.Item>
      </DescriptionList>
      <ModalWindow
        open={errorLog !== null}
        onOpenChange={(open) => !open && setErrorLog(null)}
        title={t("settings.storage.errorLogTitle")}
        size="medium"
        dataTestId="storage-sync-error-log-modal"
        footer={
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            {!window.APP_SETTINGS?.whitelabel_is_active && (
              <div>
                <a
                  href="https://labelstud.io/guide/storage.html#Troubleshooting"
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={t("settings.storage.troubleshootingAria")}
                >
                  {t("settings.storage.seeDocs")}
                </a>
                {t("settings.storage.troubleshootingSuffix")}
              </div>
            )}
            <Space>
              <CopyButton msg={errorLog ?? ""} />
              <Button variant="primary" className="w-[7rem]" onClick={() => setErrorLog(null)}>
                {t("settings.storage.close")}
              </Button>
            </Space>
          </div>
        }
      >
        <SyncErrorBody
          message={storage.meta?.error_message}
          log={errorLog ?? ""}
          codeClassName="max-h-[50vh] overflow-y-auto"
        />
      </ModalWindow>
    </div>
  );
};

const SummaryS3 = ({ storage }) => {
  const t = useT();
  return <DescriptionList.Item term={t("settings.storage.bucket")}>{storage.bucket}</DescriptionList.Item>;
};

const GSCStorage = ({ storage }) => {
  const t = useT();
  return <DescriptionList.Item term={t("settings.storage.bucket")}>{storage.bucket}</DescriptionList.Item>;
};

const AzureStorage = ({ storage }) => {
  const t = useT();
  return <DescriptionList.Item term={t("settings.storage.container")}>{storage.container}</DescriptionList.Item>;
};

const RedisStorage = ({ storage }) => {
  const t = useT();
  return (
    <>
      <DescriptionList.Item term={t("settings.storage.path")}>{storage.path}</DescriptionList.Item>
      <DescriptionList.Item term={t("settings.storage.host")}>
        {storage.host}
        {storage.port ? `:${storage.port}` : ""}
      </DescriptionList.Item>
    </>
  );
};

const LocalStorage = ({ storage }) => {
  const t = useT();
  return <DescriptionList.Item term={t("settings.storage.path")}>{storage.path}</DescriptionList.Item>;
};
