import { t, useT } from "@humansignal/core";
import { EnterpriseBadge, Message } from "@humansignal/ui";
import { IconCloudProviderGCS } from "@humansignal/icons";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";

const GcsWifEnterpriseInfo = () => {
  const t = useT();
  return (
    <Message variant="enterprise" title={t("settings.storageForm.enterprise.title")}>
      {t("settings.storageForm.enterprise.gcsWif")}{" "}
      <a
        href="https://docs.humansignal.com/guide/storage.html#Google-Cloud-Storage-with-Workload-Identity-Federation-WIF"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:no-underline"
      >
        {t("settings.storageForm.enterprise.learnMore")}
      </a>
    </Message>
  );
};

const gcsWifProvider: ProviderConfig = {
  name: "gcswif",
  title: () => t("settings.storageForm.title.gcsWif"),
  description: () => t("settings.storageForm.provider.gcsWif"),
  icon: IconCloudProviderGCS,
  disabled: true,
  badge: <EnterpriseBadge />,
  fields: [
    {
      name: "enterprise_info",
      type: "message",
      content: GcsWifEnterpriseInfo,
    },
  ],
  layout: [{ fields: ["enterprise_info"] }],
};

export default gcsWifProvider;
