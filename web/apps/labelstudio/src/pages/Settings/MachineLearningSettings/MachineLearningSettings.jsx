import { useCallback, useContext, useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Button, Typography, Spinner, EmptyState, Card, ModalWindow } from "@humansignal/ui";
import { t, useT, useUpdatePageTitle, createTitleFromSegments } from "@humansignal/core";
import { ArrowSquareOutIcon, GraphIcon } from "@humansignal/icons";
import { useAPI } from "../../../providers/ApiProvider";
import { ProjectContext } from "../../../providers/ProjectProvider";
import { MachineLearningList } from "./MachineLearningList";
import { CustomBackendDialog } from "./Forms";
import { ModelTrainingSection } from "./ModelTrainingSection";
import { TestRequest } from "./TestRequest";
import { StartModelTraining } from "./StartModelTraining";
import "./MachineLearningSettings.prefix.css";

export const MachineLearningSettings = () => {
  const t = useT();
  const api = useAPI();
  const { project, fetchProject } = useContext(ProjectContext);
  const [backends, setBackends] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useUpdatePageTitle(createTitleFromSegments([project?.title, t("settings.model.pageTitle")]));

  const fetchBackends = useCallback(async () => {
    setLoading(true);
    const models = await api.callApi("mlBackends", {
      params: {
        project: project.id,
        include_static: true,
      },
    });

    if (models) setBackends(models);
    setLoading(false);
    setLoaded(true);
  }, [project, setBackends]);

  // One dialog at a time: start training, test request, or the connect/edit form.
  const [mlDialog, setMlDialog] = useState(null);
  const closeMlDialog = () => setMlDialog(null);
  const startTrainingModal = useCallback((backend) => setMlDialog({ kind: "train", backend }), []);
  const showRequestModal = useCallback((backend) => setMlDialog({ kind: "test", backend }), []);
  const showMLFormModal = useCallback((backend) => setMlDialog({ kind: "form", backend }), []);

  useEffect(() => {
    if (project.id) {
      fetchBackends();
    }
  }, [project.id]);

  return (
    <section>
      <div className="w-[42rem]">
        <Typography variant="headline" size="medium" className="mb-base">
          {t("settings.menu.model")}
        </Typography>
        {loading && <Spinner />}
        {loaded && backends.length === 0 && (
          <Card size="compact" title="" className="bg-primary-background border-primary-border-subtler p-base">
            <EmptyState
              size="medium"
              variant="primary"
              icon={<GraphIcon weight="bold" />}
              title={t("settings.model.emptyTitle")}
              description={t("settings.model.emptyDesc")}
              actions={
                <Button
                  variant="primary"
                  look="filled"
                  onClick={() => showMLFormModal()}
                  aria-label={t("settings.model.addModelAria")}
                >
                  {t("settings.model.connectModel")}
                </Button>
              }
              footer={
                !window.APP_SETTINGS?.whitelabel_is_active && (
                  <Typography variant="label" size="small" className="text-primary-link">
                    <a
                      href="https://labelstud.io/guide/ml"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="ml-help-link"
                      aria-label={t("settings.model.learnMoreAria")}
                      className="inline-flex items-center gap-tighter hover:underline"
                    >
                      {t("settings.model.learnMore")}
                      <ArrowSquareOutIcon size={16} weight="bold" />
                    </a>
                  </Typography>
                )
              }
            />
          </Card>
        )}
        <MachineLearningList
          onEdit={(backend) => showMLFormModal(backend)}
          onTestRequest={(backend) => showRequestModal(backend)}
          onStartTraining={(backend) => startTrainingModal(backend)}
          fetchBackends={fetchBackends}
          backends={backends}
        />

        {backends.length > 0 && (
          <div className="my-wide">
            <Typography size="small" className="text-neutral-content-subtler">
              {t("settings.model.detectedIntro")}
            </Typography>
            <Typography size="small" className="text-neutral-content-subtler mt-base">
              {t("settings.model.step1Prefix")}
              <i>{t("settings.model.step1Italic")}</i>
              {t("settings.model.step1Suffix")}
            </Typography>
            <Typography size="small" className="text-neutral-content-subtler mt-tighter">
              {t("settings.model.step2")}
            </Typography>
            <Typography size="small" className="text-neutral-content-subtler mt-tighter">
              {t("settings.model.step3Prefix")}
              <i>{t("settings.model.step3Italic")}</i>
              {t("settings.model.step3Middle")}
              <i>{t("settings.model.step3Action")}</i>
              {t("settings.model.step3Suffix")}
            </Typography>
            <Typography size="small" className="text-neutral-content-subtler mt-base">
              {t("settings.model.prelabelHintPrefix")}
              <NavLink to="annotation" className="hover:underline">
                {t("settings.model.prelabelHintLink")}
              </NavLink>
              {t("settings.model.prelabelHintSuffix")}
            </Typography>
          </div>
        )}

        {backends.length > 0 && <ModelTrainingSection project={project} onSaved={() => fetchProject()} />}
      </div>
      <ModalWindow
        open={mlDialog?.kind === "train" || mlDialog?.kind === "test"}
        onOpenChange={(open) => !open && closeMlDialog()}
        title={t(mlDialog?.kind === "train" ? "settings.model.startTrainingTitle" : "settings.model.testRequestTitle")}
        size="medium"
        dataTestId="ml-settings-modal"
      >
        {mlDialog?.kind === "train" && <StartModelTraining backend={mlDialog.backend} />}
        {mlDialog?.kind === "test" && <TestRequest backend={mlDialog.backend} />}
      </ModalWindow>
      {mlDialog?.kind === "form" && (
        <CustomBackendDialog
          open
          action={mlDialog.backend ? "updateMLBackend" : "addMLBackend"}
          backend={mlDialog.backend}
          project={project}
          onClose={closeMlDialog}
          onSubmit={() => {
            fetchBackends();
            closeMlDialog();
          }}
        />
      )}
    </section>
  );
};

MachineLearningSettings.title = () => t("settings.menu.model");
MachineLearningSettings.path = "/ml";
