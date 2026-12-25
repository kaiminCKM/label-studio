import { t } from "@humansignal/core";

type HomeMessageKey =
  | "title"
  | "subtitle"
  | "createProject"
  | "allProjects"
  | "projects"
  | "activeProjects"
  | "tasks"
  | "completedTasks"
  | "completion"
  | "storage"
  | "files"
  | "recentProjects"
  | "project"
  | "data"
  | "progress"
  | "status"
  | "action"
  | "view"
  | "waiting"
  | "inProgress"
  | "completed"
  | "trend"
  | "loading"
  | "error"
  | "errorDescription"
  | "forbidden"
  | "forbiddenDescription"
  | "empty"
  | "emptyDescription"
  | "tasksUnit";

export const homeMessage = (key: HomeMessageKey, values: Record<string, string | number> = {}): string =>
  t(`home.${key}`, values);
