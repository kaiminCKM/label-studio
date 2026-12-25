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
import { t } from "@humansignal/core";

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
  title: () => t("projects.placeholder.title"),
  component: PlaceholderPage,
  nav,
});

const appPages = [
  withNav(HomePage, {
    section: "home",
    title: "nav.item.home",
    permission: "dashboard.view",
    icon: IconHome,
    order: 10,
  }),
  withNav(ProjectsPage, {
    section: "data",
    title: "nav.item.projects",
    permission: "projects.view",
    icon: IconFolder,
    order: 20,
  }),
  OrganizationPage,
  withNav(ModelsPage, {
    section: "models",
    title: "nav.item.models",
    permission: "models.view",
    icon: IconModels,
    order: 30,
  }),
  pages.AccountSettingsPage,
  createPlaceholderPage("/deliveries", {
    section: "deliveries",
    title: "nav.item.deliveries",
    permission: "deliveries.view",
    icon: IconFolderOpen,
    order: 40,
  }),
  createPlaceholderPage("/system/users", {
    section: "system",
    title: "nav.item.users",
    permission: null,
    icon: IconPeople,
    order: 50,
  }),
  createPlaceholderPage("/system/roles", {
    section: "system",
    title: "nav.item.roles",
    permission: null,
    icon: IconUserEdit,
    order: 60,
  }),
  createPlaceholderPage("/system/menus", {
    section: "system",
    title: "nav.item.menus",
    permission: null,
    icon: IconList,
    order: 70,
  }),
].filter(Boolean);

const devPages = [
  {
    path: "/design-system",
    exact: true,
    title: () => t("projects.designSystem.title"),
    component: DesignSystemShowcasePage,
  },
];

export const Pages = import.meta.env.DEV ? [...appPages, ...devPages] : appPages;
