import { getLocale, useT } from "@humansignal/core";
import { formatDistanceToNow } from "date-fns";
import { enUS as dateEnUS, zhCN as dateZhCN } from "date-fns/locale";
import { FileIcon, MagnifyingGlassIcon } from "@humansignal/icons";
import { Button, EmptyState, Select, Tooltip, Typography } from "@humansignal/ui";
import { FormControl, FormInput, FormSection, FormToggle, useFormValue, formStack } from "../../../forms";
import type { StorageFile, StorageForm } from "../values";

interface PreviewStepProps {
  form: StorageForm;
  /** The provider's name: Redis names its location a path, local files have their own path field. */
  type: string;
  filesPreview: StorageFile[] | null;
  formatSize: (bytes: number) => string;
}

const regexFilters = [
  { titleKey: "settings.storageForm.filter.images", regex: ".*.(jpe?g|png|gif)$", blob: true },
  { titleKey: "settings.storageForm.filter.videos", regex: ".*\\.(mp4|avi|mov|wmv|webm)$", blob: true },
  { titleKey: "settings.storageForm.filter.audio", regex: ".*\\.(mp3|wav|ogg|flac)$", blob: true },
  { titleKey: "settings.storageForm.filter.tabular", regex: ".*\\.(csv|tsv)$", blob: true },
  { titleKey: "settings.storageForm.filter.json", regex: ".*\\.json$", blob: false },
  { titleKey: "settings.storageForm.filter.jsonl", regex: ".*\\.jsonl$", blob: false },
  { titleKey: "settings.storageForm.filter.parquet", regex: ".*\\.parquet$", blob: false },
  { titleKey: "settings.storageForm.filter.allTasksFiles", regex: ".*\\.(json|jsonl|parquet)$", blob: false },
] as const;

const shortKey = (key: string) => (key.length > 28 ? `${key.slice(0, 12)}...${key.slice(-13)}` : key);

const FilesPreview = ({
  files,
  formatSize,
}: Pick<PreviewStepProps, "formatSize"> & { files: StorageFile[] | null }) => {
  const t = useT();
  if (files === null) {
    return (
      <EmptyState
        className="h-full p-base"
        size="small"
        variant="neutral"
        icon={<FileIcon />}
        title={t("settings.storageForm.noPreviewTitle")}
        description={t("settings.storageForm.noPreviewDescription")}
      />
    );
  }
  if (files.length === 0) {
    return (
      <EmptyState
        className="h-full p-base"
        size="small"
        variant="neutral"
        icon={<MagnifyingGlassIcon />}
        title={t("settings.storageForm.noFilesTitle")}
        description={t("settings.storageForm.noFilesDescription")}
      />
    );
  }
  return (
    <div className="flex h-full flex-col gap-tighter overflow-auto p-tight" data-testid="storage-files-preview">
      {files.map((file, index) => (
        <div
          key={file.key ?? `more-${index}`}
          className="flex justify-between gap-base rounded-small bg-neutral-surface px-tight py-tightest"
        >
          {file.key === null ? (
            <Typography variant="body" size="smaller" fontStyle="italic">
              {t("settings.storageForm.previewLimit")}
            </Typography>
          ) : (
            <Tooltip title={file.key}>
              <Typography variant="body" size="smaller" className="min-w-0 truncate">
                {shortKey(file.key)}
              </Typography>
            </Tooltip>
          )}
          <Typography variant="body" size="smaller" className="shrink-0 whitespace-nowrap text-neutral-content-subtler">
            {[
              file.last_modified &&
                formatDistanceToNow(new Date(file.last_modified), {
                  addSuffix: true,
                  locale: getLocale() === "zh-CN" ? dateZhCN : dateEnUS,
                }),
              file.size && formatSize(file.size),
            ]
              .filter(Boolean)
              .join(" • ")}
          </Typography>
        </div>
      ))}
    </div>
  );
};

export const PreviewStep = ({ form, type, filesPreview, formatSize }: PreviewStepProps) => {
  const t = useT();
  const importsFiles = Boolean(useFormValue(form, "use_blob_urls"));
  const isRedis = type === "redis";

  return (
    <div className={formStack}>
      <div className="grid grid-cols-1 gap-wide md:grid-cols-2">
        <FormSection title={t("settings.storageForm.importConfiguration")}>
          {/* Local files has its own path field in the connection step. */}
          {type !== "localfiles" && (
            <FormInput
              form={form}
              name={isRedis ? "path" : "prefix"}
              label={t(isRedis ? "settings.storageForm.pathToFiles" : "settings.storageForm.bucketPrefix")}
              description={t(
                isRedis ? "settings.storageForm.pathDescriptionRedis" : "settings.storageForm.pathDescriptionBucket",
              )}
              placeholder={t("settings.storageForm.pathPlaceholder")}
            />
          )}

          <FormControl
            form={form}
            name="use_blob_urls"
            label={t("settings.storageForm.importMethod")}
            description={t("settings.storageForm.importMethodDescription")}
          >
            {(field) => (
              <Select
                name={field.name}
                triggerProps={{ id: field.id, "aria-describedby": field["aria-describedby"] }}
                value={field.value ? "Files" : "Tasks"}
                onChange={(method: string) => {
                  field.onChange(method === "Files");
                  // A filter written for one method does not fit the other.
                  form.setValue("regex_filter", "");
                }}
                onBlur={field.onBlur}
                options={[
                  { value: "Files", label: t("settings.storageForm.importMethodFiles") },
                  { value: "Tasks", label: t("settings.storageForm.importMethodTasks") },
                ]}
                placeholder={t("settings.storageForm.selectImportMethod")}
                disabled={field.disabled}
                invalid={field.invalid}
              />
            )}
          </FormControl>

          <FormInput
            form={form}
            name="regex_filter"
            label={t("settings.storageForm.fileNameFilter")}
            description={t("settings.storageForm.fileNameFilterDescription")}
            placeholder={t(
              importsFiles
                ? "settings.storageForm.filterPlaceholderFiles"
                : "settings.storageForm.filterPlaceholderTasks",
            )}
          />
          <div className="flex flex-wrap items-center gap-tighter">
            <Typography variant="body" size="smaller" className="text-neutral-content-subtler">
              {t("settings.storageForm.commonFilters")}
            </Typography>
            {regexFilters
              .filter((filter) => filter.blob === importsFiles)
              .map((filter) => (
                <Button
                  key={filter.regex}
                  type="button"
                  look="ghost"
                  size="smaller"
                  onClick={() => form.setValue("regex_filter", filter.regex)}
                >
                  {t(filter.titleKey)}
                </Button>
              ))}
          </div>

          <FormToggle
            form={form}
            name="recursive_scan"
            label={t("settings.storageForm.scanSubfolders")}
            description={t("settings.storageForm.scanSubfoldersDescription")}
          />
        </FormSection>

        <FormSection title={t("settings.storageForm.filesPreview")}>
          <div className="h-[340px] overflow-hidden rounded-small border border-neutral-border">
            <FilesPreview files={filesPreview} formatSize={formatSize} />
          </div>
        </FormSection>
      </div>
    </div>
  );
};
