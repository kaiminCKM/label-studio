import { useT } from "@humansignal/core";
import { Message, Typography } from "@humansignal/ui";
import { FormSection, useFormValues, formStack } from "../../../forms";
import type { ProviderConfig } from "../types/common";
import type { StorageFile, StorageForm } from "../values";

interface ReviewStepProps {
  form: StorageForm;
  config?: ProviderConfig;
  filesPreview?: StorageFile[] | null;
  formatSize: (bytes: number) => string;
}

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div className="flex min-w-0 flex-col gap-tightest">
    <Typography variant="body" size="small" className="text-neutral-content-subtler">
      {label}
    </Typography>
    <Typography variant="label" size="medium">
      {value}
    </Typography>
  </div>
);

/** The preview ends with a row without a key when the storage holds more files than the preview lists. */
const summarize = (files: StorageFile[], formatSize: (bytes: number) => string, t: ReturnType<typeof useT>) => {
  const hasMore = files[files.length - 1]?.key === null;
  const listed = hasMore ? files.slice(0, -1) : files;
  const bytes = listed.reduce((sum, file) => sum + (file.size || 0), 0);
  return {
    count: hasMore
      ? t("settings.storageForm.review.moreThanFiles", { count: listed.length })
      : t("settings.storageForm.review.filesCount", { count: listed.length }),
    size: hasMore ? t("settings.storageForm.review.moreThanSize", { size: formatSize(bytes) }) : formatSize(bytes),
  };
};

export const ReviewStep = ({ form, config, filesPreview, formatSize }: ReviewStepProps) => {
  const t = useT();
  const values = useFormValues(form);
  const summary = filesPreview ? summarize(filesPreview, formatSize, t) : null;

  return (
    <div className={formStack}>
      <div className="grid grid-cols-2 gap-base">
        <Detail
          label={t("settings.storageForm.review.provider")}
          value={typeof config?.title === "function" ? config.title() : (config?.title ?? values.provider)}
        />
        <Detail
          label={t("settings.storageForm.review.location")}
          value={values.bucket || values.container || t("settings.storageForm.review.notSpecified")}
        />
        {values.prefix && <Detail label={t("settings.storageForm.review.prefix")} value={values.prefix} />}
        {summary && (
          <>
            <Detail label={t("settings.storageForm.review.filesToImport")} value={summary.count} />
            <Detail label={t("settings.storageForm.review.totalSize")} value={summary.size} />
          </>
        )}
      </div>

      <Message variant="primary" title={t("settings.storageForm.review.importTitle")}>
        {t("settings.storageForm.review.importMessage")}
      </Message>
    </div>
  );
};
