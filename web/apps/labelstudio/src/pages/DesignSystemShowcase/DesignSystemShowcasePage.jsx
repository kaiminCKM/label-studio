import { useState } from "react";
import { Button, DataTable, SearchInput, Select } from "@humansignal/ui";
import { BrandLogo, BrandMark } from "../../assets/images";
import {
  DialogShell,
  FilterBar,
  MetricCard,
  STATUS_TAG_TONES,
  StatusTag,
  TableContainer,
} from "../../components/DesignSystem";

const TONE_LABELS = {
  success: "已完成",
  processing: "进行中",
  pending: "未开始",
  error: "失败",
  warning: "已暂停",
};

const STATUS_OPTIONS = [
  { value: "all", label: "全部状态" },
  { value: "processing", label: "进行中" },
  { value: "success", label: "已完成" },
  { value: "pending", label: "未开始" },
];

const PROJECT_ROWS = [
  { name: "道路交通目标检测", type: "YOLO", status: "success", progress: "100%" },
  { name: "客服语音转写", type: "ASR", status: "processing", progress: "72%" },
  { name: "商品图像分类", type: "图像分类", status: "pending", progress: "0%" },
];

const PROJECT_COLUMNS = [
  { accessorKey: "name", header: "项目名称" },
  { accessorKey: "type", header: "数据类型" },
  {
    accessorKey: "status",
    header: "状态",
    cell: ({ row }) => <StatusTag tone={row.original.status} label={TONE_LABELS[row.original.status]} />,
  },
  { accessorKey: "progress", header: "标注进度" },
];

export const DesignSystemShowcasePage = () => {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [refreshCount, setRefreshCount] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="flex flex-1 flex-col gap-wide bg-component-page-background p-wide text-neutral-content">
      <section className="flex flex-wrap items-center justify-between gap-wide rounded-8 border border-component-card-border bg-component-card-surface p-base">
        <div className="flex flex-wrap items-center gap-wide">
          <BrandLogo className="text-neutral-content" role="img" aria-label="迈智数" />
          <div className="flex items-center gap-tight rounded-8 border border-component-card-border bg-component-page-background p-tight">
            <BrandMark role="img" aria-label="迈智数" />
            <span className="text-label-small text-neutral-content-subtle">折叠图标</span>
          </div>
        </div>
        <span className="text-body-small text-neutral-content-subtler">品牌与通用组件示例（开发环境）</span>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="text-title-small font-semibold text-neutral-content">状态标签</div>
        <div className="flex flex-wrap items-center gap-tight rounded-8 border border-component-card-border bg-component-card-surface p-base">
          {STATUS_TAG_TONES.map((tone) => (
            <StatusTag key={tone} tone={tone} label={TONE_LABELS[tone]} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="text-title-small font-semibold text-neutral-content">指标卡</div>
        <div className="grid gap-tight md:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="项目总数" value="14" description="当前组织内全部标注项目" />
          <MetricCard title="任务总数" value="124" description="含待标注与已完成任务" />
          <MetricCard title="整体完成率" value="55%" progress={55} progressLabel="整体完成率 55%" />
          <MetricCard title="存储占用" value="24.2 MB" description="本地上传文件与导出产物" />
        </div>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="text-title-small font-semibold text-neutral-content">筛选栏</div>
        <FilterBar
          onRefresh={() => setRefreshCount((count) => count + 1)}
          refreshLabel="刷新"
          actions={<span className="text-label-small text-neutral-content-subtler">{`已刷新 ${refreshCount} 次`}</span>}
        >
          <div className="min-w-0 flex-1">
            <SearchInput
              className="w-full"
              placeholder="搜索项目名称/描述"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="shrink-0">
            <Select options={STATUS_OPTIONS} value={status} onChange={setStatus} placeholder="全部状态" />
          </div>
        </FilterBar>
      </section>

      <section className="flex flex-col gap-tight">
        <div className="flex items-center justify-between gap-tight">
          <div className="text-title-small font-semibold text-neutral-content">表格容器</div>
          <Button type="button" onClick={() => setDialogOpen(true)}>
            打开弹窗示例
          </Button>
        </div>
        <TableContainer
          title="最近项目"
          description="表格浅灰表头、细分割线与状态标签组合示例"
          extra={<StatusTag tone="processing" label="2 个项目进行中" />}
        >
          <DataTable data={PROJECT_ROWS} columns={PROJECT_COLUMNS} />
        </TableContainer>
      </section>

      <DialogShell
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="新建标注项目"
        description="弹窗骨架示例：统一标题、内容区与底部操作区"
        footer={
          <div className="flex justify-end gap-tight">
            <Button type="button" variant="neutral" look="outlined" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button type="button" onClick={() => setDialogOpen(false)}>
              保存
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-tight">
          <span className="text-label-medium text-neutral-content">项目名称</span>
          <div className="rounded-8 border border-component-card-border bg-component-page-background px-tight py-tight text-body-medium text-neutral-content">
            道路交通目标检测（示例）
          </div>
          <div className="flex items-center gap-tight">
            <span className="text-label-small text-neutral-content-subtle">当前状态</span>
            <StatusTag tone="processing" label="配置中" />
          </div>
        </div>
      </DialogShell>
    </div>
  );
};
