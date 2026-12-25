import { t } from "@humansignal/core";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";
import { IconCloudProviderAzure } from "@humansignal/icons";
import { z } from "zod";

export const azureProvider: ProviderConfig = {
  name: "azure",
  title: "Azure Blob Storage",
  description: () => t("settings.storageForm.provider.azure"),
  icon: IconCloudProviderAzure,
  fields: [
    {
      name: "container",
      type: "text",
      label: () => t("settings.storageForm.field.containerName"),
      required: true,
      placeholder: "my-azure-container",
      schema: z.string().min(1, "settings.storageForm.error.containerNameRequired"),
    },
    {
      name: "prefix",
      type: "text",
      label: () => t("settings.storageForm.field.bucketPrefix"),
      placeholder: "path/to/files",
      schema: z.string().optional().default(""),
      target: "export",
    },
    {
      name: "account_name",
      type: "password",
      label: () => t("settings.storageForm.field.accountName"),
      autoComplete: "off",
      accessKey: true,
      placeholder: "mystorageaccount",
      schema: z.string().optional().default(""),
    },
    {
      name: "account_key",
      type: "password",
      label: () => t("settings.storageForm.field.accountKey"),
      autoComplete: "new-password",
      accessKey: true,
      placeholder: () => t("settings.storageForm.field.accountKeyPlaceholder"),
      schema: z.string().optional().default(""),
    },
    {
      name: "presign",
      type: "toggle",
      label: () => t("settings.storageForm.field.presign"),
      description: () => t("settings.storageForm.field.presignDesc"),
      schema: z.boolean().default(true),
      target: "import",
      resetConnection: false,
    },
    {
      name: "presign_ttl",
      type: "counter",
      label: () => t("settings.storageForm.field.presignTtl"),
      min: 1,
      max: 10080,
      step: 1,
      schema: z.number().min(1).max(10080).default(15),
      target: "import",
      resetConnection: false,
      dependsOn: {
        field: "presign",
        value: true,
      },
    },
  ],
  layout: [
    { fields: ["container"], group: () => t("settings.storageForm.group.location") },
    { fields: ["prefix"], group: () => t("settings.storageForm.group.location") },
    { fields: ["account_name", "account_key"], group: () => t("settings.storageForm.group.credentials") },
    { fields: ["presign", "presign_ttl"], spans: [8, 4], group: () => t("settings.storageForm.group.fileAccess") },
  ],
};

export default azureProvider;
