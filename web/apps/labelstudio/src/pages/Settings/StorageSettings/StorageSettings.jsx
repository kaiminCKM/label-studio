import { Button, EmptyState, Spinner, Tooltip, Typography, Card } from "@humansignal/ui";
import {
  AppCloudCustomIcon,
  IconCloudProviderAzure,
  IconCloudProviderGCS,
  IconCloudProviderRedis,
  IconCloudProviderS3,
  IconExternal,
} from "@humansignal/icons";
import { useEffect, useRef } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { t, useT, useUpdatePageTitle, createTitleFromSegments } from "@humansignal/core";
import { useProject } from "../../../providers/ProjectProvider";
import { cn } from "../../../utils/bem";
import { StorageSet } from "./StorageSet";
import { useStorageCard } from "./hooks/useStorageCard";
import "./StorageSettings.prefix.css";

export const StorageSettings = () => {
  const t = useT();
  const { project } = useProject();
  const rootClass = cn("storage-settings"); // TODO: Remove in the next BEM cleanup
  const history = useHistory();
  const location = useLocation();
  const sourceStorageRef = useRef();
  const targetStorageRef = useRef();

  useUpdatePageTitle(createTitleFromSegments([project?.title, t("settings.storage.pageTitle")]));

  // Fetch storage data at parent level
  const sourceStorage = useStorageCard("", project?.id);
  const targetStorage = useStorageCard("export", project?.id);

  // Check if any storages exist
  const hasAnyStorages = sourceStorage.storages?.length > 0 || targetStorage.storages?.length > 0;
  const isLoading = sourceStorage.loading || targetStorage.loading;
  const isLoaded = sourceStorage.loaded && targetStorage.loaded;

  // Handle auto-open query parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    if (urlParams.get("open") === "source" && isLoaded) {
      // Auto-trigger "Add Source Storage" modal
      setTimeout(() => {
        sourceStorageRef.current?.openAddModal();
      }, 100); // Small delay to ensure component is mounted

      // Clean URL by removing the query parameter
      history.replace(location.pathname);
    }
  }, [location, history, isLoaded]);

  return (
    <section className="max-w-[680px] flex flex-col min-h-full">
      <Typography variant="headline" size="medium" className="mb-base">
        {t("settings.storage.title")}
      </Typography>
      {hasAnyStorages && (
        <Typography size="small" className="text-neutral-content-subtler mb-wider">
          {t("settings.storage.description")}
        </Typography>
      )}

      {isLoading && !isLoaded && <Spinner size="large" fill />}

      {/* Always render StorageSet components (hidden when showing EmptyState) so refs are populated */}
      <div className={!hasAnyStorages && isLoaded ? "hidden" : ""}>
        <div className="grid grid-cols-2 gap-wider">
          <StorageSet
            ref={sourceStorageRef}
            title={t("settings.storage.sourceTitle")}
            buttonLabel={t("settings.storage.addSource")}
            rootClass={rootClass}
            storageTypes={sourceStorage.storageTypes}
            storages={sourceStorage.storages}
            storagesLoaded={sourceStorage.storagesLoaded}
            loading={sourceStorage.loading}
            loaded={sourceStorage.loaded}
            fetchStorages={sourceStorage.fetchStorages}
          />

          <StorageSet
            ref={targetStorageRef}
            title={t("settings.storage.targetTitle")}
            target="export"
            buttonLabel={t("settings.storage.addTarget")}
            rootClass={rootClass}
            storageTypes={targetStorage.storageTypes}
            storages={targetStorage.storages}
            storagesLoaded={targetStorage.storagesLoaded}
            loading={targetStorage.loading}
            loaded={targetStorage.loaded}
            fetchStorages={targetStorage.fetchStorages}
          />
        </div>
      </div>

      {/* Show EmptyState when no storages exist */}
      {!hasAnyStorages && isLoaded && !isLoading && (
        <Card size="compact" title="" className="bg-primary-background border-primary-border-subtler p-base">
          <EmptyState
            size="medium"
            variant="primary"
            icon={<AppCloudCustomIcon />}
            title={t("settings.storage.emptyTitle")}
            description={t("settings.storage.description")}
            additionalContent={
              <div className="flex items-center justify-center gap-base" data-testid="dm-storage-provider-icons">
                <Tooltip title="Amazon S3">
                  <div className="flex items-center justify-center p-tight" aria-label="Amazon S3">
                    <IconCloudProviderS3 width={32} height={32} className="text-neutral-content-subtler" />
                  </div>
                </Tooltip>
                <Tooltip title="Google Cloud Storage">
                  <div className="flex items-center justify-center p-tight" aria-label="Google Cloud Storage">
                    <IconCloudProviderGCS width={32} height={32} className="text-neutral-content-subtler" />
                  </div>
                </Tooltip>
                <Tooltip title="Azure Blob Storage">
                  <div className="flex items-center justify-center p-tight" aria-label="Azure Blob Storage">
                    <IconCloudProviderAzure width={32} height={32} className="text-neutral-content-subtler" />
                  </div>
                </Tooltip>
                <Tooltip title="Redis Storage">
                  <div className="flex items-center justify-center p-tight" aria-label="Redis Storage">
                    <IconCloudProviderRedis width={32} height={32} className="text-neutral-content-subtler" />
                  </div>
                </Tooltip>
              </div>
            }
            actions={
              <div className="flex gap-base">
                <Button
                  data-testid="add-source-storage-button-empty-state"
                  aria-label={t("settings.storage.addSource")}
                  onClick={() => sourceStorageRef.current?.openAddModal()}
                >
                  {t("settings.storage.addSource")}
                </Button>
                <Button
                  data-testid="add-target-storage-button-empty-state"
                  aria-label={t("settings.storage.addTarget")}
                  onClick={() => targetStorageRef.current?.openAddModal()}
                >
                  {t("settings.storage.addTarget")}
                </Button>
              </div>
            }
            footer={
              !window.APP_SETTINGS?.whitelabel_is_active && (
                <Typography variant="label" size="small" className="text-primary-link">
                  <a
                    href="https://docs.humansignal.com/guide/storage"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="storage-help-link"
                    aria-label={t("settings.storage.learnMoreAria")}
                    className="inline-flex items-center gap-tighter hover:underline"
                  >
                    {t("settings.storage.learnMore")}
                    <IconExternal width={16} height={16} />
                  </a>
                </Typography>
              )
            }
          />
        </Card>
      )}
    </section>
  );
};

StorageSettings.title = () => t("settings.menu.cloudStorage");
StorageSettings.path = "/storage";
