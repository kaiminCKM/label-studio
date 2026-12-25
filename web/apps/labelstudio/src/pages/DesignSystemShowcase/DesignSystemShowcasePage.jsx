import { useState } from "react";
import { Button, DataTable, SearchInput, Select } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { BrandLogo, BrandMark } from "../../assets/images";
import {
  DialogShell,
  FilterBar,
  MetricCard,
  STATUS_TAG_TONES,
  StatusTag,
  TableContainer,
} from "../../components/DesignSystem";

const TONE_KEYS = {
  success: "projects.designSystem.showcase.status.success",
  processing: "projects.designSystem.showcase.status.processing",
  pending: "projects.designSystem.showcase.status.pending",
  error: "projects.designSystem.showcase.status.error",
  warning: "projects.designSystem.showcase.status.warning",
};

const PROJECT_ROWS = [
  { name: "道路交通目标检测", type: "YOLO", status: "success", progress: "100%" },
  { name: "客服语音转写", type: "ASR", status: "processing", progress: "72%" },
  { name: "商品图像分类", type: "图像分类", status: "pending", progress: "0%" },
];

export const DesignSystemShowcasePage = () => {
  const t = useT();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [refreshCount, setRefreshCount] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);

  const statusOptions = [
    { value: "all", label: t("projects.designSystem.showcase.status.all") },
    { value: "processing", label: t("projects.designSystem.showcase.status.processing") },
    { value: "success", label: t("projects.designSystem.showcase.status.success") },
    { value: "pending", label: t("projects.designSystem.showcase.status.pending") },
  ];

  const projectColumns = [
    { accessorKey: "name", header: t("home.project") },
    { accessorKey: "type", header: t("projects.designSystem.showcase.dataType") },
    {
      accessorKey: "status",
      header: t("home.status"),
      cell: ({ row }) => <StatusTag tone={row.original.status} label={t(TONE_KEYS[row.original.status])} />,
    },
    { accessorKey: "progress", header: t("home.progress") },
  ];

  return (
    <div className="flex flex-1 flex-col gap-wide bg-component-page-background p-wide text-neutral-content">
      <section className="flex flex-wrap items-center justify-between gap-wide rounded-8 border border-component-card-border bg-component-card-surface p-base">
        <div className="flex flex-wrap items-center gap-wide">
          <BrandLogo className="text-neutral-content" role="img" aria-label="迈智数" />
          <div className="flex items-center gap-tight rounded-8 border border-component-card-border bg-component-page-background p-tight">
            <BrandMark role="img" aria-label="迈智数" />
            <span className="text-label-small text-neutral-content-subtle">
              {t("projects.designSystem.showcase.collapseIcon")}
            </span>
          </div>
        </div>
        <span className="text-body-small text-neutral-content-subtler">
          {t("projects.designSystem.showcase.subtitle")}
        </span>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="text-title-small font-semibold text-neutral-content">
          {t("projects.designSystem.showcase.statusTags")}
        </div>
        <div className="flex flex-wrap items-center gap-tight rounded-8 border border-component-card-border bg-component-card-surface p-base">
          {STATUS_TAG_TONES.map((tone) => (
            <StatusTag key={tone} tone={tone} label={t(TONE_KEYS[tone])} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="text-title-small font-semibold text-neutral-content">
          {t("projects.designSystem.showcase.metrics")}
        </div>
        <div className="grid gap-tight md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title={t("home.projects")}
            value="14"
            description={t("projects.designSystem.showcase.totalProjectsDesc")}
          />
          <MetricCard
            title={t("home.tasks")}
            value="124"
            description={t("projects.designSystem.showcase.totalTasksDesc")}
          />
          <MetricCard
            title={t("home.completion")}
            value="55%"
            progress={55}
            progressLabel={t("projects.designSystem.showcase.completionProgressAria", { progress: 55 })}
          />
          <MetricCard
            title={t("home.storage")}
            value="24.2 MB"
            description={t("projects.designSystem.showcase.storageDesc")}
          />
        </div>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="text-title-small font-semibold text-neutral-content">
          {t("projects.designSystem.showcase.filterBar")}
        </div>
        <FilterBar
          onRefresh={() => setRefreshCount((count) => count + 1)}
          refreshLabel={t("common.refresh")}
          actions={
            <span className="text-label-small text-neutral-content-subtler">
              {t("projects.designSystem.showcase.refreshedCount", { count: refreshCount })}
            </span>
          }
        >
          <div className="min-w-0 flex-1">
            <SearchInput
              className="w-full"
              placeholder={t("projects.designSystem.showcase.searchPlaceholder")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="shrink-0">
            <Select
              options={statusOptions}
              value={status}
              onChange={setStatus}
              placeholder={t("projects.designSystem.showcase.status.all")}
            />
          </div>
        </FilterBar>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="flex items-center justify-between gap-tight">
          <div className="text-title-small font-semibold text-neutral-content">
            {t("projects.designSystem.showcase.tableContainer")}
          </div>
          <Button type="button" onClick={() => setDialogOpen(true)}>
            {t("projects.designSystem.showcase.openDialog")}
          </Button>
        </div>
        <TableContainer
          title={t("home.recentProjects")}
          description={t("projects.designSystem.showcase.recentDescription")}
          extra={
            <StatusTag tone="processing" label={t("projects.designSystem.showcase.inProgressCount", { count: 2 })} />
          }
        >
          <DataTable data={PROJECT_ROWS} columns={projectColumns} />
        </TableContainer>
      </section>

      <DialogShell
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={t("projects.designSystem.showcase.newProject")}
        description={t("projects.designSystem.showcase.dialogDescription")}
        footer={
          <div className="flex justify-end gap-tight">
            <Button type="button" variant="neutral" look="outlined" onClick={() => setDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="button" onClick={() => setDialogOpen(false)}>
              {t("common.save")}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-tight">
          <span className="text-label-medium text-neutral-content">{t("home.project")}</span>
          <div className="rounded-8 border border-component-card-border bg-component-page-background px-tight py-tight text-body-medium text-neutral-content">
            道路交通目标检测（示例）
          </div>
          <div className="flex items-center gap-tight">
            <span className="text-label-small text-neutral-content-subtle">
              {t("projects.designSystem.showcase.currentStatus")}
            </span>
            <StatusTag tone="processing" label={t("projects.designSystem.showcase.configuring")} />
          </div>
        </div>
      </DialogShell>
    </div>
  );
};
