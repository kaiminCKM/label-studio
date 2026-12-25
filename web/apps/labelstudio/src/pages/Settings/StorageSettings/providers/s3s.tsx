import { t, useT } from "@humansignal/core";
import { EnterpriseBadge, Message } from "@humansignal/ui";
import { IconCloudProviderS3 } from "@humansignal/icons";
import type { ProviderConfig } from "@humansignal/app-common/blocks/StorageProviderForm/types/provider";

const S3sEnterpriseInfo = () => {
  const t = useT();
  return (
    <Message variant="enterprise" title={t("settings.storageForm.enterprise.title")}>
      {t("settings.storageForm.enterprise.s3s")}{" "}
      <a
        href="https://docs.humansignal.com/guide/storage.html#Set-up-an-S3-connection-with-IAM-role-access"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:no-underline"
      >
        {t("settings.storageForm.enterprise.learnMore")}
      </a>
    </Message>
  );
};

const s3sProvider: ProviderConfig = {
  name: "s3s",
  title: () => t("settings.storageForm.title.s3s"),
  description: () => t("settings.storageForm.provider.s3s"),
  icon: IconCloudProviderS3,
  disabled: true,
  badge: <EnterpriseBadge />,
  fields: [
    {
      name: "enterprise_info",
      type: "message",
      content: S3sEnterpriseInfo,
    },
  ],
  layout: [{ fields: ["enterprise_info"] }],
};

export default s3sProvider;
