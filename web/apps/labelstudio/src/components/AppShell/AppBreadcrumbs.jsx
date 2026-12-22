import { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { useBreadcrumbs, useRoutesMap } from "../../providers/RoutesProvider";
import { NAV_SECTIONS } from "./navigation";

const buildCrumbs = (breadcrumbs, routes) => {
  const items = [];

  for (const crumb of breadcrumbs) {
    const navRoute = routes.find((route) => route.nav && route.path === crumb.path);
    if (!navRoute?.nav) {
      items.push(crumb);
      continue;
    }

    const section = NAV_SECTIONS.find((item) => item.key === navRoute.nav.section);
    const title = navRoute.nav.title ?? crumb.title;
    if (section && section.label !== title) {
      items.push({ key: `${section.key}-section`, title: section.label });
    }
    items.push({ ...crumb, key: `${crumb.key ?? crumb.path}-nav`, title });
  }

  return items;
};

export const AppBreadcrumbs = () => {
  const breadcrumbs = useBreadcrumbs();
  const routes = useRoutesMap();
  const items = useMemo(() => buildCrumbs(breadcrumbs, routes), [breadcrumbs, routes]);

  return (
    <nav className="lsf-app-shell-breadcrumbs" aria-label="面包屑">
      <ol className="lsf-app-shell-breadcrumbs__list">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const key = `${item.key ?? item.path ?? item.title}-${index}`;
          return (
            <li key={key} className="lsf-app-shell-breadcrumbs__item">
              {!isLast && item.path ? (
                <NavLink to={item.path} data-external className="lsf-app-shell-breadcrumbs__link">
                  {item.title}
                </NavLink>
              ) : (
                <span className={isLast ? "lsf-app-shell-breadcrumbs__current" : "lsf-app-shell-breadcrumbs__label"}>
                  {item.title}
                </span>
              )}
              {!isLast && <span className="lsf-app-shell-breadcrumbs__separator">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
