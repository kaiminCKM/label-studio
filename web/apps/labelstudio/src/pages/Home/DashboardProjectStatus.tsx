import { formatNumber, useLocale } from "@humansignal/core";
import { StatusTag } from "../../components/DesignSystem/StatusTag";
import { homeMessage } from "./messages";

export interface ProjectTaskStats {
  task_count: number;
  completed_task_count: number;
}

export interface DashboardProject extends ProjectTaskStats {
  id: number;
  title: string;
  completion_rate: number;
  status: "待标注" | "进行中" | "已完成";
  color: string;
}

type ProjectStatusKey = "waiting" | "inProgress" | "completed";

interface ProjectProgress {
  completionRate: number;
  status: ProjectStatusKey;
}

const STATUS_TONES: Record<ProjectStatusKey, "pending" | "processing" | "success"> = {
  waiting: "pending",
  inProgress: "processing",
  completed: "success",
};

export const getProjectProgress = ({ task_count, completed_task_count }: ProjectTaskStats): ProjectProgress => {
  if (task_count <= 0 || completed_task_count <= 0) return { completionRate: 0, status: "waiting" };
  if (completed_task_count >= task_count) return { completionRate: 100, status: "completed" };
  return { completionRate: (completed_task_count / task_count) * 100, status: "inProgress" };
};

export const DashboardProjectProgress = ({ project }: { project: ProjectTaskStats }) => {
  useLocale();
  const { completionRate } = getProjectProgress(project);
  const label = formatNumber(completionRate / 100, { style: "percent", maximumFractionDigits: 1 });

  return (
    <div className="flex flex-col gap-tighter">
      <div className="flex items-center justify-end gap-tight">
        <span className="text-body-small text-neutral-content-subtler">{label}</span>
      </div>
      <div
        className="h-tight overflow-hidden rounded-full bg-neutral-emphasis"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={completionRate}
        aria-valuetext={label}
        aria-label={homeMessage("progress")}
      >
        <div className="h-full bg-primary-surface" style={{ width: `${completionRate}%` }} />
      </div>
    </div>
  );
};

export const DashboardProjectStatus = ({ project }: { project: ProjectTaskStats }) => {
  useLocale();
  const { status } = getProjectProgress(project);
  return <StatusTag tone={STATUS_TONES[status]} label={homeMessage(status)} />;
};
