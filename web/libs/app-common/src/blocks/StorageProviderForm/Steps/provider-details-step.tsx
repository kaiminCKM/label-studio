import { useT } from "@humansignal/core";
import { Message } from "@humansignal/ui";
import { FormInput, FormSection, FormToggle, formStack } from "../../../forms";
import { ProviderForm } from "../components/provider-form";
import type { ProviderConfig } from "../types/common";
import type { StorageForm, StorageTarget } from "../values";

interface ProviderDetailsStepProps {
  form: StorageForm;
  /** The chosen provider's name, for the message when it is not one the wizard knows. */
  provider?: string;
  config?: ProviderConfig;
  isEditMode?: boolean;
  target?: StorageTarget;
}

export const ProviderDetailsStep = ({
  form,
  provider,
  config,
  isEditMode = false,
  target,
}: ProviderDetailsStepProps) => {
  const t = useT();

  if (!config) {
    return (
      <Message variant="negative">
        {provider
          ? t("settings.storageForm.error.unknownProvider", { provider })
          : t("settings.storageForm.error.noProvider")}
      </Message>
    );
  }

  return (
    <div className={formStack}>
      <FormInput
        form={form}
        name="title"
        label={t("settings.storageForm.storageTitle")}
        description={t("settings.storageForm.storageTitleDescription")}
        placeholder={t("settings.storageForm.storageTitlePlaceholder")}
        required
      />

      <ProviderForm form={form} provider={config} isEditMode={isEditMode} target={target} />

      {target === "export" && (
        <FormToggle
          form={form}
          name="can_delete_objects"
          label={t("settings.storageForm.canDeleteObjects")}
          description={t("settings.storageForm.canDeleteObjectsDescription")}
        />
      )}
    </div>
  );
};
