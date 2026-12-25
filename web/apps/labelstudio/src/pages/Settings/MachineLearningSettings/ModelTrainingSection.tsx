import { z } from "zod";
import { useT } from "@humansignal/core";
import { Card } from "@humansignal/ui";
import { Form, FormActions, FormMessage, FormSection, FormToggle, useAppForm } from "@humansignal/app-common/forms";

type Project = { id: number; start_training_on_annotation_update?: boolean };

const schema = z.object({ start_training_on_annotation_update: z.boolean() });

/** Whether connected models get a /train request on each annotation submission. */
export const ModelTrainingSection = ({ project, onSaved }: { project: Project; onSaved: () => void }) => {
  const t = useT();
  const form = useAppForm({
    schema,
    values: { start_training_on_annotation_update: Boolean(project.start_training_on_annotation_update) },
    action: "updateProject",
    params: { pk: project.id },
    savedMessage: t("settings.common.savedMessage"),
    onSuccess: onSaved,
  });

  return (
    <Card id="model-training-section">
      <Card.Content>
        <Form form={form}>
          <FormSection title={t("settings.model.training.configuration")}>
            <FormToggle
              form={form}
              name="start_training_on_annotation_update"
              label={t("settings.model.training.toggleLabel")}
              description={t("settings.model.training.toggleDesc")}
            />
          </FormSection>
          <FormMessage />
          <FormActions
            saveLabel={t("settings.common.save")}
            savingLabel={t("settings.common.saving")}
            savedLabel={t("settings.common.saved")}
            data-testid="ml-settings-save-button"
          />
        </Form>
      </Card.Content>
    </Card>
  );
};
