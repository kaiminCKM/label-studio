import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { Button } from "@humansignal/ui";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { FC } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "jotai";
import { MemoryRouter, useLocation } from "react-router-dom";
import { setLocale } from "@humansignal/core";
import * as ApiProviderModule from "../../providers/ApiProvider";

mock.module("../CreateProject/CreateProject", () => ({
  CreateProject: ({ onClose }: { onClose: () => void }) => (
    <div role="dialog" aria-label="create project dialog">
      <Button onClick={onClose}>close</Button>
    </div>
  ),
}));

const { HomePage } = await import("./HomePage");
import { DashboardChart } from "./DashboardChart";
import { DashboardProjectProgress, DashboardProjectStatus, getProjectProgress } from "./DashboardProjectStatus";

const trend = Array.from({ length: 14 }, (_, index) => ({
  date: `2026-12-${String(index + 10).padStart(2, "0")}`,
  count: 0,
}));

const dashboard = {
  metrics: {
    project_count: 1,
    active_project_count: 1,
    task_count: 1200,
    completed_task_count: 300,
    completion_rate: 25,
    storage_bytes: 1536,
    storage_file_count: 2,
  },
  recent_projects: [
    {
      id: 42,
      title: "Image quality review",
      task_count: 1200,
      completed_task_count: 300,
      completion_rate: 25,
      status: "进行中" as const,
      color: "",
    },
  ],
  task_trend: trend,
};

const wrapResponse = <T,>(body: T, status = 200) => ({
  ...body,
  response: body,
  $meta: {
    status,
    ok: status >= 200 && status < 300,
    headers: new Map<string, string>(),
    url: "/api/projects/dashboard/",
  },
});

const Location = () => <output aria-label="current path">{useLocation().pathname}</output>;
const Home = HomePage as FC<{ children?: React.ReactNode }>;

const renderHome = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <Provider>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Home />
          <Location />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
};

describe("dashboard overview", () => {
  let callApi = mock(async () => wrapResponse(dashboard));

  beforeEach(() => {
    setLocale("zh-CN");
    callApi = mock(async () => wrapResponse(dashboard));
    spyOn(ApiProviderModule, "useAPI").mockReturnValue({ callApi } as never);
  });

  afterEach(() => setLocale("zh-CN"));

  it("renders metrics and updates text, numbers and dates when the locale changes without refetching", async () => {
    renderHome();
    expect(await screen.findByText("Image quality review")).toBeInTheDocument();
    expect(screen.getByText("已完成 300 条")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "标注进度" })).toHaveAttribute("aria-valuenow", "25");
    expect(screen.getByText("进行中")).toHaveAttribute("data-tone", "processing");
    expect(screen.getByRole("progressbar", { name: "整体完成率" })).toHaveAttribute("aria-valuenow", "25");
    expect(screen.getAllByRole("img", { name: /12月10日: 0/ })).toHaveLength(1);

    act(() => setLocale("en-US"));

    expect(screen.getByText("Dashboard overview")).toBeInTheDocument();
    expect(screen.getByText("300 completed")).toBeInTheDocument();
    expect(screen.getByText("1.5 KB")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progress" })).toHaveAttribute("aria-valuetext", "25%");
    expect(screen.getByRole("img", { name: "Dec 10: 0" })).toBeInTheDocument();
    expect(callApi).toHaveBeenCalledTimes(1);
    expect(callApi).toHaveBeenCalledWith("projectDashboard", {
      suppressError: true,
      signal: expect.any(AbortSignal),
    });
  });

  it("navigates to all projects and the existing project data route", async () => {
    renderHome();
    fireEvent.click(await screen.findByRole("button", { name: "查看" }));
    expect(screen.getByLabelText("current path")).toHaveTextContent("/projects/42/data");
    fireEvent.click(screen.getByRole("button", { name: "查看全部项目" }));
    expect(screen.getByLabelText("current path")).toHaveTextContent("/projects");
  });

  it("does not render stale dashboard data after a 403 response", async () => {
    callApi.mockResolvedValue(wrapResponse({ error: "Permission denied" }, 403) as never);
    renderHome();
    expect(await screen.findByText("你没有查看首页概览的权限。")).toBeInTheDocument();
    expect(screen.getByText("请联系组织管理员申请查看首页概览的权限。")).toBeInTheDocument();
    expect(screen.queryByText("项目总数")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it.each([
    null,
    wrapResponse({ error: "Service unavailable" }, 503),
  ])("handles unsuccessful API results without reading metrics", async (result) => {
    callApi.mockResolvedValue(result as never);
    renderHome();
    expect(await screen.findByText("无法加载首页数据，请稍后重试。")).toBeInTheDocument();
    expect(screen.queryByText("你没有查看首页概览的权限。")).not.toBeInTheDocument();
  });

  it("keeps fourteen zero buckets and a creation entry when there are no projects", async () => {
    callApi.mockResolvedValue(
      wrapResponse({
        metrics: {
          project_count: 0,
          active_project_count: 0,
          task_count: 0,
          completed_task_count: 0,
          completion_rate: 0,
          storage_bytes: 0,
          storage_file_count: 0,
        },
        recent_projects: [],
        task_trend: trend,
      }) as never,
    );
    renderHome();
    expect(await screen.findByText("还没有标注项目")).toBeInTheDocument();
    expect(screen.getByText("创建项目并导入数据后即可查看概览。")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "新建标注项目" })).toHaveLength(2);
    expect(screen.getByText("0 B")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: /: 0$/ })).toHaveLength(14);

    fireEvent.click(screen.getAllByRole("button", { name: "新建标注项目" })[1]);
    expect(screen.getByRole("dialog", { name: "create project dialog" })).toBeInTheDocument();
  });

  it("renders the loading state until the request finishes", async () => {
    let resolve!: (value: ReturnType<typeof wrapResponse<typeof dashboard>>) => void;
    callApi.mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    renderHome();
    expect(screen.getByText("正在加载首页数据…")).toBeInTheDocument();
    await act(async () => resolve(wrapResponse(dashboard)));
    await waitFor(() => expect(screen.queryByText("正在加载首页数据…")).not.toBeInTheDocument());
  });
});

describe("shared project progress", () => {
  it.each([
    [0, 0, 0, "waiting"],
    [5, 0, 0, "waiting"],
    [4, 1, 25, "inProgress"],
    [4, 4, 100, "completed"],
  ] as const)("derives progress and status for %i tasks and %i completed tasks", (total, completed, rate, status) => {
    expect(getProjectProgress({ task_count: total, completed_task_count: completed })).toEqual({
      completionRate: rate,
      status,
    });
  });

  it("allows a project list consumer to render progress using only task counts", () => {
    setLocale("en-US");
    render(
      <>
        <DashboardProjectProgress project={{ task_count: 3, completed_task_count: 1 }} />
        <DashboardProjectStatus project={{ task_count: 3, completed_task_count: 1 }} />
      </>,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "33.3%");
    expect(screen.getByText("In progress")).toHaveAttribute("data-tone", "processing");
    act(() => setLocale("zh-CN"));
    expect(screen.getByRole("progressbar", { name: "标注进度" })).toBeInTheDocument();
    expect(screen.getByText("进行中")).toBeInTheDocument();
  });

  it("uses UTC dates even when the browser timezone is west of UTC", () => {
    const previousTimezone = process.env.TZ;
    process.env.TZ = "America/Los_Angeles";
    setLocale("en-US");
    try {
      render(<DashboardChart items={[{ date: "2026-12-10", count: 1200 }]} />);
      const chart = screen.getByRole("region", { name: "Tasks created in the last 14 days" });
      expect(within(chart).getByRole("img", { name: "Dec 10: 1,200" })).toBeInTheDocument();
      expect(within(chart).getByText("12/10")).toBeInTheDocument();
      expect(within(chart).queryByText("12/11")).not.toBeInTheDocument();
    } finally {
      process.env.TZ = previousTimezone;
      setLocale("zh-CN");
    }
  });
});
