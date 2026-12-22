import { IconFolder, IconFolderOpen, IconGear, IconHome, IconModels } from "@humansignal/icons";

export const NAV_SECTIONS = [
  { key: "home", label: "首页", icon: IconHome, collapsible: false, order: 10 },
  { key: "data", label: "数据接入", icon: IconFolder, order: 20 },
  { key: "models", label: "模型管理", icon: IconModels, order: 30 },
  { key: "deliveries", label: "数据集交付", icon: IconFolderOpen, order: 40 },
  { key: "system", label: "系统管理", icon: IconGear, order: 50 },
];

/** 权限过滤钩子，T07 接入后端权限后按菜单项 permission 过滤，当前原样返回。 */
export const filterNavItems = (items) => items;

export const buildNavGroups = (routes) => {
  const entries = filterNavItems(
    routes
      .filter((route) => route?.nav?.section && route?.path)
      .map((route, index) => ({
        key: route.nav.key ?? route.path,
        label: route.nav.title ?? route.title ?? route.path,
        path: route.path,
        icon: route.nav.icon,
        section: route.nav.section,
        permission: route.nav.permission ?? null,
        order: route.nav.order ?? index,
      })),
  );

  return NAV_SECTIONS.slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((section) => ({
      ...section,
      items: entries.filter((entry) => entry.section === section.key).sort((a, b) => a.order - b.order),
    }))
    .filter((section) => section.items.length > 0);
};

export const isNavItemActive = (pathname, path) => {
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
};
