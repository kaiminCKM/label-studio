import { z } from "zod";
import { Badge, Card, ColorSwatchGroup, Radio, Tooltip, Typography } from "@humansignal/ui";
import { SparkleIcon } from "@humansignal/icons";
import { t, useT } from "@humansignal/core";
import { useContext } from "react";
import {
  Form,
  FormActions,
  FormControl,
  FormInput,
  FormMessage,
  FormRadioGroup,
  FormTextArea,
  useAppForm,
} from "@humansignal/app-common/forms";
import projectColors from "../../config/project-colors.json";
import { ProjectContext } from "../../providers/ProjectProvider";
import { cn } from "../../utils/bem";
import { HeidiTips } from "../../components/HeidiTips/HeidiTips";
import { WorkspacePlaceholder } from "../../components/WorkspacePlaceholder/WorkspacePlaceholder";
import { FF_LSDV_E_297, isFF } from "../../utils/feature-flags";
import { createURL } from "../../components/HeidiTips/utils";

// The preset project colours: stored values the API saves as they are, not styling.
const COLORS: { value: string; name: string }[] = projectColors;

const SAMPLINGS = [
  {
    value: "Sequential sampling",
    labelKey: "settings.general.sampling.sequential",
    descriptionKey: "settings.general.sampling.sequentialDesc",
  },
  {
    value: "Uniform sampling",
    labelKey: "settings.general.sampling.uniform",
    descriptionKey: "settings.general.sampling.uniformDesc",
  },
];

const schema = z.object({
  title: z.string(),
  description: z.string(),
  color: z.string(),
  sampling: z.string(),
});

type Project = {
  id: number;
  title?: string;
  description?: string;
  color?: string;
  sampling?: string;
};

export const GeneralSettings = () => {
  const t = useT();
  const context = useContext(ProjectContext);
  const project = context.project as Project;
  const { fetchProject } = context;
  const enterpriseHints = isFF(FF_LSDV_E_297);

  const form = useAppForm({
    schema,
    values: {
      title: project.title ?? "",
      description: project.description ?? "",
      color: project.color ?? "",
      sampling: project.sampling ?? "",
    },
    action: "updateProject",
    params: { pk: project.id },
    savedMessage: t("settings.common.savedMessage"),
    onSuccess: () => {
      if (project.id) fetchProject(project.id, true);
    },
  });

  return (
    <div className={cn("general-settings").toClassName()}>
      <div className={cn("general-settings").elem("wrapper").toClassName()}>
        <Typography variant="headline" size="medium" className="mb-tight">
          {t("settings.general.title")}
        </Typography>
        <Card className="w-full max-w-[40rem]">
          <Card.Content>
            <Form form={form}>
              <FormInput form={form} name="title" label={t("settings.general.projectName")} />
              <FormTextArea form={form} name="description" label={t("settings.general.description")} rows={5} />
              {enterpriseHints && <WorkspacePlaceholder experiment="project_settings_tip" />}
              <FormControl form={form} name="color" label={t("settings.general.color")}>
                {({ value, onChange, "aria-describedby": describedBy }) => (
                  <ColorSwatchGroup
                    aria-label={t("settings.general.color")}
                    aria-describedby={describedBy}
                    presets={COLORS}
                    allowCustom={false}
                    value={value}
                    onValueChange={onChange}
                  />
                )}
              </FormControl>
              <FormRadioGroup form={form} name="sampling" label={t("settings.general.taskSampling")}>
                {SAMPLINGS.map(({ value, labelKey, descriptionKey }) => (
                  <Radio key={value} value={value} label={t(labelKey)} description={t(descriptionKey)} />
                ))}
                {enterpriseHints && (
                  <Radio
                    value=""
                    disabled
                    label={
                      <span className="inline-flex items-center gap-tightest">
                        {t("settings.general.sampling.uncertainty")}
                        <Tooltip title={t("settings.general.sampling.enterpriseTooltip")}>
                          <Badge variant="enterprise" icon={<SparkleIcon />} size="small" look="ghost" />
                        </Tooltip>
                      </span>
                    }
                    description={
                      <>
                        {t("settings.general.sampling.uncertaintyDesc")}{" "}
                        <a
                          target="_blank"
                          href={createURL("https://docs.humansignal.com/guide/active_learning", {
                            experiment: "project_settings_workspace",
                            treatment: "workspaces",
                          })}
                          rel="noreferrer"
                        >
                          {t("settings.general.sampling.learnMore")}
                        </a>
                      </>
                    }
                  />
                )}
              </FormRadioGroup>
              <FormMessage />
              <FormActions
                saveLabel={t("settings.common.save")}
                savingLabel={t("settings.common.saving")}
                savedLabel={t("settings.common.saved")}
                data-testid="general-settings-save-button"
              />
            </Form>
          </Card.Content>
        </Card>
      </div>
      {enterpriseHints && <HeidiTips collection="projectSettings" />}
    </div>
  );
};

GeneralSettings.title = () => t("settings.menu.general");
GeneralSettings.path = "/";
GeneralSettings.exact = true;
