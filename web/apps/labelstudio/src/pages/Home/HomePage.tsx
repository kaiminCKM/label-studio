import { FolderOpenIcon } from "@humansignal/icons";
import { formatNumber, formatLocalizedFileSize, useLocale, useUpdatePageTitle } from "@humansignal/core";
import { Button, Card, EmptyState, Spinner, Typography } from "@humansignal/ui";
import { useQuery } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useHistory } from "react-router-dom";
import { useAPI } from "../../providers/ApiProvider";
import { CreateProject } from "../CreateProject/CreateProject";
import type { Page } from "../types/Page";
import { creationDialogOpen } from "./atoms";
import { DashboardChart } from "./DashboardChart";
import { DashboardProjectProgress, DashboardProjectStatus, type DashboardProject } from "./DashboardProjectStatus";
import { homeMessage } from "./messages";

interface DashboardResponse {
  metrics: {
    project_count: number;
    active_project_count: number;
    task_count: number;
    completed_task_count: number;
    completion_rate: number;
    storage_bytes: number;
    storage_file_count: number;
  };
  recent_projects: DashboardProject[];
  task_trend: { date: string; count: number }[];
}

class DashboardRequestError extends Error {
  constructor(readonly status?: number) {
    super("Dashboard request failed");
  }
}

export const HomePage: Page = () => {
  const api = useAPI();
  const history = useHistory();
  useLocale();
  const [modalIsOpen, setModalIsOpen] = useAtom(creationDialogOpen);
  useUpdatePageTitle("Home");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["projects", "dashboard"],
    queryFn: async ({ signal }) => {
      const result = await api.callApi<DashboardResponse>("projectDashboard", { suppressError: true, signal });
      if (!result || result.error || !result.$meta.ok) {
        throw new DashboardRequestError(result?.$meta.status);
      }
      return result;
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center gap-tight py-widest" aria-live="polite">
        <Spinner />
        <span className="sr-only">{homeMessage("loading")}</span>
      </main>
    );
  }

  if (isError || !data) {
    const forbidden = error instanceof DashboardRequestError && error.status === 403;
    return (
      <main className="p-wide">
        <EmptyState
          size="medium"
          variant="negative"
          icon={<FolderOpenIcon />}
          title={forbidden ? homeMessage("forbidden") : homeMessage("error")}
          description={homeMessage(forbidden ? "forbiddenDescription" : "errorDescription")}
        />
      </main>
    );
  }

  const metrics = data.metrics;
  const metricCards = [
    {
      label: homeMessage("projects"),
      value: formatNumber(metrics.project_count),
      description: homeMessage("activeProjects", { count: formatNumber(metrics.active_project_count) }),
    },
    {
      label: homeMessage("tasks"),
      value: formatNumber(metrics.task_count),
      description: homeMessage("completedTasks", { count: formatNumber(metrics.completed_task_count) }),
    },
    {
      label: homeMessage("completion"),
      value: formatNumber(metrics.completion_rate / 100, { style: "percent", maximumFractionDigits: 1 }),
      description: homeMessage("tasksUnit", {
        completed: formatNumber(metrics.completed_task_count),
        total: formatNumber(metrics.task_count),
      }),
      progress: Math.max(0, Math.min(100, metrics.completion_rate)),
    },
    {
      label: homeMessage("storage"),
      value: formatLocalizedFileSize(metrics.storage_bytes),
      description: homeMessage("files", { count: formatNumber(metrics.storage_file_count) }),
    },
  ];

  return (
    <main className="flex flex-col gap-wide p-wide">
      <header className="flex flex-wrap items-center justify-between gap-base">
        <div className="flex flex-col gap-tighter">
          <Typography variant="headline" size="medium">
            {homeMessage("title")}
          </Typography>
          <Typography className="text-neutral-content-subtler">{homeMessage("subtitle")}</Typography>
        </div>
        <div className="flex flex-wrap items-center gap-tight">
          <Button look="outlined" onClick={() => history.push("/projects")}>
            {homeMessage("allProjects")}
          </Button>
          <Button onClick={() => setModalIsOpen(true)}>{homeMessage("createProject")}</Button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-base sm:grid-cols-2 xl:grid-cols-4" aria-label={homeMessage("title")}>
        {metricCards.map((metric) => (
          <Card key={metric.label} size="compact">
            <div className="flex flex-col gap-tight">
              <Typography className="text-neutral-content-subtler">{metric.label}</Typography>
              <Typography variant="headline" size="medium">
                {metric.value}
              </Typography>
              <Typography className="text-neutral-content-subtler">{metric.description}</Typography>
              {"progress" in metric && typeof metric.progress === "number" ? (
                <div
                  className="h-tightest overflow-hidden rounded-full bg-neutral-emphasis"
                  role="progressbar"
                  aria-label={metric.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={metric.progress}
                  aria-valuetext={metric.value}
                >
                  <div className="h-full bg-primary-surface" style={{ width: `${metric.progress}%` }} />
                </div>
              ) : null}
            </div>
          </Card>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-wide xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,1fr)]">
        <Card size="compact" title={homeMessage("recentProjects")}>
          {data.recent_projects.length === 0 ? (
            <EmptyState
              size="medium"
              variant="neutral"
              icon={<FolderOpenIcon />}
              title={homeMessage("empty")}
              description={homeMessage("emptyDescription")}
              actions={
                <Button look="outlined" onClick={() => setModalIsOpen(true)}>
                  {homeMessage("createProject")}
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left">
                <thead>
                  <tr className="border-b border-neutral-border-subtle text-neutral-content-subtler">
                    <th className="p-tight">{homeMessage("project")}</th>
                    <th className="p-tight">{homeMessage("data")}</th>
                    <th className="p-tight">{homeMessage("progress")}</th>
                    <th className="p-tight">{homeMessage("status")}</th>
                    <th className="p-tight">{homeMessage("action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_projects.map((project) => (
                    <tr key={project.id} className="border-b border-neutral-border-subtle">
                      <td className="p-tight">
                        <div className="flex items-center gap-tight">
                          <span
                            className="h-tight w-tight shrink-0 rounded-full bg-primary-surface"
                            aria-hidden="true"
                          />
                          <span className="truncate text-neutral-content">{project.title}</span>
                        </div>
                      </td>
                      <td className="p-tight text-neutral-content">{formatNumber(project.task_count)}</td>
                      <td className="p-tight">
                        <div className="flex flex-col gap-tighter">
                          <DashboardProjectProgress project={project} />
                          <span className="text-body-smaller text-neutral-content-subtler">
                            {homeMessage("tasksUnit", {
                              completed: formatNumber(project.completed_task_count),
                              total: formatNumber(project.task_count),
                            })}
                          </span>
                        </div>
                      </td>
                      <td className="p-tight text-neutral-content">
                        <DashboardProjectStatus project={project} />
                      </td>
                      <td className="p-tight">
                        <Button
                          look="outlined"
                          size="small"
                          onClick={() => history.push(`/projects/${project.id}/data`)}
                        >
                          {homeMessage("view")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card size="compact" className="min-w-0 overflow-hidden">
          <DashboardChart items={data.task_trend} />
        </Card>
      </section>
      {modalIsOpen && <CreateProject onClose={() => setModalIsOpen(false)} />}
    </main>
  );
};

HomePage.title = "Home";
HomePage.path = "/";
HomePage.exact = true;
