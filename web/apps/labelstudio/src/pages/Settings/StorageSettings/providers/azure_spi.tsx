import { t, useT } from "@humansignal/core";
import { EnterpriseBadge, Message } from "@humansignal/ui";
import { IconCloudProviderAzure } from "@humansignal/icons";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";

const AzureSpiEnterpriseInfo = () => {
  const t = useT();
  return (
    <Message variant="enterprise" title={t("settings.storageForm.enterprise.title")}>
      {t("settings.storageForm.enterprise.azureSpi")}{" "}
      <a
        href="https://docs.humansignal.com/guide/storage.html#Azure-Blob-Storage-with-Service-Principal-authentication"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:no-underline"
      >
        {t("settings.storageForm.enterprise.learnMore")}
      </a>
    </Message>
  );
};

const azureSpiProvider: ProviderConfig = {
  name: "azure_spi",
  title: () => t("settings.storageForm.title.azureSpi"),
  description: () => t("settings.storageForm.provider.azureSpi"),
  icon: IconCloudProviderAzure,
  disabled: true,
  badge: <EnterpriseBadge />,
  fields: [
    {
      name: "enterprise_info",
      type: "message",
      content: AzureSpiEnterpriseInfo,
    },
  ],
  layout: [{ fields: ["enterprise_info"] }],
};

export default azureSpiProvider;
