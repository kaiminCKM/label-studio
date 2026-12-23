import {
  IconFolder,
  IconFolderOpen,
  IconHome,
  IconList,
  IconModels,
  IconPeople,
  IconUserEdit,
} from "@humansignal/icons";
import { ProjectsPage } from "./Projects/Projects";
import { HomePage } from "./Home/HomePage";
import { OrganizationPage } from "./Organization";
import { ModelsPage } from "./Organization/Models/ModelsPage";
import { PlaceholderPage } from "./Placeholder/PlaceholderPage";
import { DesignSystemShowcasePage } from "./DesignSystemShowcase/DesignSystemShowcasePage";
import { pages } from "@humansignal/app-common";

const withNav = (page, nav) => {
  if (typeof page === "function") {
    return {
      path: page.path,
      exact: page.exact,
      title: page.title,
      routes: page.routes,
      pages: page.pages,
      component: page,
      nav,
    };
  }

  return { ...page, nav };
};

const createPlaceholderPage = (path, nav) => ({
  path,
  exact: true,
  title: nav.title,
  component: PlaceholderPage,
  nav,
});

const appPages = [
  withNav(HomePage, {
    section: "home",
    title: "首页",
    permission: "dashboard.view",
    icon: IconHome,
    order: 10,
  }),
  withNav(ProjectsPage, {
    section: "data",
    title: "项目",
    permission: "projects.view",
    icon: IconFolder,
    order: 20,
  }),
  OrganizationPage,
  withNav(ModelsPage, {
    section: "models",
    title: "模型仓库",
    permission: "models.view",
    icon: IconModels,
    order: 30,
  }),
  pages.AccountSettingsPage,
  createPlaceholderPage("/deliveries", {
    section: "deliveries",
    title: "交付中心",
    permission: "deliveries.view",
    icon: IconFolderOpen,
    order: 40,
  }),
  createPlaceholderPage("/system/users", {
    section: "system",
    title: "用户管理",
    permission: null,
    icon: IconPeople,
    order: 50,
  }),
  createPlaceholderPage("/system/roles", {
    section: "system",
    title: "角色管理",
    permission: null,
    icon: IconUserEdit,
    order: 60,
  }),
  createPlaceholderPage("/system/menus", {
    section: "system",
    title: "菜单管理",
    permission: null,
    icon: IconList,
    order: 70,
  }),
].filter(Boolean);

const devPages = [
  {
    path: "/design-system",
    exact: true,
    title: "设计系统",
    component: DesignSystemShowcasePage,
  },
];

export const Pages = import.meta.env.DEV ? [...appPages, ...devPages] : appPages;
