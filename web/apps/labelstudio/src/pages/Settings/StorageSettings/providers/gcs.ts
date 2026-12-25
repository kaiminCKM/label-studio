import { t } from "@humansignal/core";
import { z } from "zod";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";
import { IconCloudProviderGCS } from "@humansignal/icons";

export const gcsProvider: ProviderConfig = {
  name: "gcs",
  title: "Google Cloud Storage",
  description: () => t("settings.storageForm.provider.gcs"),
  icon: IconCloudProviderGCS,
  fields: [
    {
      name: "bucket",
      type: "text",
      label: () => t("settings.storageForm.field.bucketName"),
      required: true,
      schema: z.string().min(1, "settings.storageForm.error.bucketNameRequired"),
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
      name: "google_application_credentials",
      type: "password",
      label: () => t("settings.storageForm.field.googleCredentials"),
      description: () => t("settings.storageForm.field.googleCredentialsDesc"),
      autoComplete: "new-password",
      accessKey: true,
      schema: z.string().optional().default(""), // JSON validation could be added if needed
    },
    {
      name: "google_project_id",
      type: "text",
      label: () => t("settings.storageForm.field.googleProjectId"),
      description: () => t("settings.storageForm.field.googleProjectIdDesc"),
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
    { fields: ["bucket"], group: () => t("settings.storageForm.group.location") },
    { fields: ["prefix"], group: () => t("settings.storageForm.group.location") },
    { fields: ["google_application_credentials"], group: () => t("settings.storageForm.group.credentials") },
    { fields: ["google_project_id"], group: () => t("settings.storageForm.group.credentials") },
    { fields: ["presign", "presign_ttl"], spans: [8, 4], group: () => t("settings.storageForm.group.fileAccess") },
  ],
};

export default gcsProvider;
