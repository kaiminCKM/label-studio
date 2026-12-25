import { EnterpriseBadge, Field, Select } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { createURL } from "../HeidiTips/utils";

const WORKSPACES_DOCS = "https://docs.humansignal.com/guide/manage_projects#Create-workspaces-to-organize-projects";

/**
 * The Enterprise workspace field, shown disabled as a hint of what Enterprise adds. It holds no value, so it is
 * never part of a form's data. `experiment` tags the docs link for the tips experiment of the page it is on.
 */
export const WorkspacePlaceholder = ({ experiment }: { experiment: string }) => {
  const t = useT();

  return (
    <Field
      label={
        <span className="inline-flex items-center gap-tight">
          {t("ui.workspace.label")}
          <EnterpriseBadge size="small" />
        </span>
      }
      description={
        <>
          {t("ui.workspace.description")}{" "}
          <a
            target="_blank"
            href={createURL(WORKSPACES_DOCS, { experiment, treatment: "simplify_project_management" })}
            rel="noreferrer"
            className="underline hover:no-underline"
          >
            {t("ui.workspace.learnMore")}
          </a>
        </>
      }
    >
      <Select placeholder={t("common.selectPlaceholder")} disabled options={[]} />
    </Field>
  );
};
