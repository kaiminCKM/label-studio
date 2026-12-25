import { t, useT } from "@humansignal/core";
import { z } from "zod";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";
import { IconFolderOpen } from "@humansignal/icons";
import { Message } from "@humansignal/ui";

const localFilesDocumentRoot =
  typeof window === "undefined" ? undefined : window.APP_SETTINGS?.local_files_document_root;
const localFilesServingEnabled =
  typeof window === "undefined" ? true : window.APP_SETTINGS?.local_files_serving_enabled !== false;
const isCommunityEdition =
  typeof window === "undefined" ? false : window.APP_SETTINGS?.version?.edition === "Community";
const trimTrailingSeparators = (value?: string) => value?.replace(/[/\\]+$/, "");
const defaultPathExample = localFilesDocumentRoot
  ? `${trimTrailingSeparators(localFilesDocumentRoot)}/your-subdirectory`
  : undefined;

const pathSchema = defaultPathExample
  ? z.string().min(1, "settings.storageForm.error.pathRequired").default(defaultPathExample)
  : z.string().min(1, "settings.storageForm.error.pathRequired");

const LocalFilesServingWarning = () => {
  const t = useT();
  if (localFilesServingEnabled) return null;
  return (
    <>
      <Message variant="negative" title={t("settings.storageForm.localFiles.disabledTitle")}>
        {t("settings.storageForm.localFiles.disabledDesc")}
        <a href="https://labelstud.io/guide/storage.html#Local-storage" target="_blank" rel="noreferrer">
          {t("settings.storageForm.localFiles.disabledLink")}
        </a>
      </Message>
      {isCommunityEdition && (
        <Message variant="primary" className="mt-tight">
          {t("settings.storageForm.localFiles.tip")}
        </Message>
      )}
    </>
  );
};

export const localFilesProvider: ProviderConfig = {
  name: "localfiles",
  title: "Local Files",
  description: () => t("settings.storageForm.provider.localFiles"),
  icon: () => (
    <IconFolderOpen
      width={40}
      height={40}
      style={{
        color: "var(--color-accent-canteloupe-base)",
        filter: "drop-shadow(0px 0px 12px var(--color-accent-canteloupe-base))",
      }}
    />
  ),
  fields: [
    {
      name: "serving_warning",
      type: "message",
      content: LocalFilesServingWarning,
    },
    {
      name: "path",
      type: "text",
      label: () => t("settings.storageForm.field.absoluteLocalPath"),
      required: true,
      placeholder: defaultPathExample || "/data/my-folder/subdirectory",
      schema: pathSchema,
      defaultValue: defaultPathExample,
      description: () => t("settings.storageForm.field.localPathDesc", { root: localFilesDocumentRoot }),
    },
  ],
  layout: [{ fields: ["serving_warning"] }, { fields: ["path"] }],
};

export default localFilesProvider;
