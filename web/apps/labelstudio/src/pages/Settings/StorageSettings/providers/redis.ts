import { t } from "@humansignal/core";
import { z } from "zod";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";
import { IconCloudProviderRedis } from "@humansignal/icons";

export const redisProvider: ProviderConfig = {
  name: "redis",
  title: "Redis Storage",
  description: () => t("settings.storageForm.provider.redis"),
  icon: IconCloudProviderRedis,
  fields: [
    {
      name: "db",
      type: "text",
      label: () => t("settings.storageForm.field.dbNumber"),
      placeholder: "1",
      schema: z.string().default("1"),
    },
    {
      name: "password",
      type: "password",
      label: () => t("settings.storageForm.field.password"),
      autoComplete: "new-password",
      placeholder: () => t("settings.storageForm.field.passwordPlaceholder"),
      schema: z.string().optional().default(""),
    },
    {
      name: "host",
      type: "text",
      label: () => t("settings.storageForm.field.host"),
      required: true,
      placeholder: "redis://example.com",
      schema: z.string().min(1, "settings.storageForm.error.hostRequired"),
    },
    {
      name: "port",
      type: "text",
      label: () => t("settings.storageForm.field.port"),
      placeholder: "6379",
      schema: z.string().default("6379"),
    },
    {
      name: "prefix",
      type: "text",
      label: () => t("settings.storageForm.field.bucketPrefix"),
      placeholder: "path/to/files",
      schema: z.string().optional().default(""),
      target: "export",
    },
  ],
  layout: [{ fields: ["host", "port", "db", "password"], spans: [4, 2, 3, 3] }, { fields: ["prefix"] }],
};

export default redisProvider;
