import { useCallback, useContext, useEffect, useState } from "react";
import { Divider } from "../../../components/Divider/Divider";
import { EmptyState, Card, Spinner } from "@humansignal/ui";
import { Typography } from "@humansignal/ui";
import { IconExternal, AnnotationPredictionIcon } from "@humansignal/icons";
import { t, useT, useUpdatePageTitle, createTitleFromSegments } from "@humansignal/core";
import { useAPI } from "../../../providers/ApiProvider";
import { ProjectContext } from "../../../providers/ProjectProvider";
import { PredictionsList } from "./PredictionsList";
import { ImportPredictionsExample } from "./ImportPredictionsExample";

export const PredictionsSettings = () => {
  const t = useT();
  const api = useAPI();
  const { project } = useContext(ProjectContext);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useUpdatePageTitle(createTitleFromSegments([project?.title, t("settings.predictions.pageTitle")]));

  const fetchVersions = useCallback(async () => {
    setLoading(true);
    const versions = await api.callApi("projectModelVersions", {
      params: {
        pk: project.id,
        extended: true,
      },
    });

    if (versions) setVersions(versions.static);
    setLoading(false);
    setLoaded(true);
  }, [project, setVersions]);

  useEffect(() => {
    if (project.id) {
      fetchVersions();
    }
  }, [project]);

  return (
    <section className="max-w-[42rem]">
      <Typography variant="headline" size="medium" className="mb-tight">
        {t("settings.predictions.title")}
      </Typography>
      <div>
        {loading && <Spinner />}

        {loaded && versions.length > 0 && (
          <>
            <Typography variant="title" size="medium">
              {t("settings.predictions.listTitle")}
            </Typography>
            <Typography size="small" className="text-neutral-content-subtler mt-base mb-wider">
              {t("settings.predictions.listDesc")}
            </Typography>
          </>
        )}

        {loaded && versions.length === 0 && (
          <Card size="compact" title="" className="bg-primary-background border-primary-border-subtler p-base">
            <EmptyState
              size="medium"
              variant="primary"
              icon={<AnnotationPredictionIcon />}
              title={t("settings.predictions.emptyTitle")}
              description={t("settings.predictions.emptyDesc")}
              footer={
                !window.APP_SETTINGS?.whitelabel_is_active && (
                  <Typography variant="label" size="small" className="text-primary-link">
                    <a
                      href="https://labelstud.io/guide/predictions"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="predictions-help-link"
                      aria-label={t("settings.predictions.learnMoreAria")}
                      className="inline-flex items-center gap-tighter hover:underline"
                    >
                      {t("settings.predictions.learnMore")}
                      <IconExternal width={16} height={16} />
                    </a>
                  </Typography>
                )
              }
            />
          </Card>
        )}

        <PredictionsList project={project} versions={versions} fetchVersions={fetchVersions} />

        <ImportPredictionsExample />

        <Divider height={32} />
      </div>
    </section>
  );
};

PredictionsSettings.title = () => t("settings.menu.predictions");
PredictionsSettings.path = "/predictions";
