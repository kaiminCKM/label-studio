import { t, useT } from "@humansignal/core";
import { EnterpriseBadge, Message } from "@humansignal/ui";
import { IconCloudProviderDatabricks } from "@humansignal/icons";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";

const DatabricksEnterpriseInfo = () => {
  const t = useT();
  return (
    <Message variant="enterprise" title={t("settings.storageForm.enterprise.title")}>
      {t("settings.storageForm.enterprise.databricks")}{" "}
      <a
        href="https://docs.humansignal.com/guide/storage.html#Databricks-Files-UC-Volumes"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:no-underline"
      >
        {t("settings.storageForm.enterprise.learnMore")}
      </a>
    </Message>
  );
};

const databricksProvider: ProviderConfig = {
  name: "databricks",
  title: () => t("settings.storageForm.title.databricks"),
  description: () => t("settings.storageForm.provider.databricks"),
  icon: IconCloudProviderDatabricks,
  disabled: true,
  badge: <EnterpriseBadge />,
  fields: [
    {
      name: "enterprise_info",
      type: "message",
      content: DatabricksEnterpriseInfo,
    },
  ],
  layout: [{ fields: ["enterprise_info"] }],
};

export default databricksProvider;
