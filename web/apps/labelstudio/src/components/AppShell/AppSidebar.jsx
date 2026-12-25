import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { Button } from "@humansignal/ui";
import { IconChevronDown, IconCollapse, IconExpand } from "@humansignal/icons";
import { BrandLogo, BrandMark } from "../../assets/images";
import { useFixedLocation, useRoutesMap } from "../../providers/RoutesProvider";
import { buildNavGroups, isNavItemActive } from "./navigation";
import { useT } from "@humansignal/core";

const SIDEBAR_COLLAPSED_KEY = "lsf-app-shell:sidebar-collapsed";
const NAV_EXPANDED_KEY = "lsf-app-shell:nav-expanded";
const NARROW_VIEWPORT_QUERY = "(max-width: 767px)";

const getIsNarrowViewport = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(NARROW_VIEWPORT_QUERY).matches;

const readExpandedState = () => {
  try {
    const value = JSON.parse(localStorage.getItem(NAV_EXPANDED_KEY) ?? "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
};

export const AppSidebar = () => {
  const t = useT();
  const location = useFixedLocation();
  const routes = useRoutesMap();
  const groups = useMemo(() => buildNavGroups(routes), [routes]);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true");
  const [isNarrow, setIsNarrow] = useState(getIsNarrowViewport);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState(readExpandedState);
  const effectiveCollapsed = isNarrow ? !mobileExpanded : collapsed;

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(NARROW_VIEWPORT_QUERY);
    const onChange = (event) => {
      setIsNarrow(event.matches);
      if (!event.matches) setMobileExpanded(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const activeGroupKey = useMemo(
    () =>
      groups.find(
        (group) =>
          group.collapsible !== false && group.items.some((item) => isNavItemActive(location.pathname, item.path)),
      )?.key,
    [groups, location.pathname],
  );
  const previousPath = useRef(location.pathname);

  useEffect(() => {
    const pathChanged = previousPath.current !== location.pathname;
    previousPath.current = location.pathname;
    if (!activeGroupKey) return;

    setExpandedGroups((prev) => {
      const hasStoredState = Object.hasOwn(prev, activeGroupKey);
      if (!pathChanged && hasStoredState) return prev;
      if (prev[activeGroupKey] === true) return prev;

      const next = { ...prev, [activeGroupKey]: true };
      localStorage.setItem(NAV_EXPANDED_KEY, JSON.stringify(next));
      return next;
    });
  }, [activeGroupKey, location.pathname]);

  const toggleCollapsed = () => {
    if (isNarrow) {
      setMobileExpanded((prev) => !prev);
      return;
    }
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  };

  const toggleGroup = (key) => {
    setExpandedGroups((prev) => {
      const next = { ...prev, [key]: prev[key] !== true };
      localStorage.setItem(NAV_EXPANDED_KEY, JSON.stringify(next));
      return next;
    });
  };

  return (
    <aside className={`lsf-app-shell-sidebar${effectiveCollapsed ? " lsf-app-shell-sidebar_collapsed" : ""}`}>
      <div className="lsf-app-shell-sidebar__brand">
        {effectiveCollapsed ? (
          <BrandMark className="lsf-app-shell-sidebar__mark" role="img" aria-label="迈智数" />
        ) : (
          <BrandLogo className="lsf-app-shell-sidebar__logo" role="img" aria-label="迈智数" />
        )}
      </div>
      <nav
        className="lsf-app-shell-sidebar__nav"
        aria-label={t("shell.mainNavAria")}
        onClick={(event) => {
          if (isNarrow && mobileExpanded && event.target instanceof Element && event.target.closest("a")) {
            setMobileExpanded(false);
          }
        }}
      >
        {effectiveCollapsed ? (
          <ul className="lsf-app-shell-sidebar__items">
            {groups.flatMap((group) =>
              group.items.map((item) => {
                const Icon = item.icon ?? group.icon;
                const active = isNavItemActive(location.pathname, item.path);
                return (
                  <li key={item.key}>
                    <NavLink
                      to={item.path}
                      exact={item.path === "/"}
                      title={t(item.labelKey)}
                      aria-label={t(item.labelKey)}
                      className={`lsf-app-shell-sidebar__link lsf-app-shell-sidebar__link_icon${
                        active ? " lsf-app-shell-sidebar__link_active" : ""
                      }`}
                      data-external
                    >
                      <span className="lsf-app-shell-sidebar__icon">{Icon && <Icon />}</span>
                    </NavLink>
                  </li>
                );
              }),
            )}
          </ul>
        ) : (
          groups.map((group) => {
            const groupActive = group.items.some((item) => isNavItemActive(location.pathname, item.path));

            if (group.collapsible === false && group.items.length === 1) {
              const item = group.items[0];
              const Icon = item.icon ?? group.icon;
              return (
                <div key={group.key} className="lsf-app-shell-sidebar__group">
                  <NavLink
                    to={item.path}
                    exact={item.path === "/"}
                    className={`lsf-app-shell-sidebar__link${
                      isNavItemActive(location.pathname, item.path) ? " lsf-app-shell-sidebar__link_active" : ""
                    }`}
                    data-external
                  >
                    <span className="lsf-app-shell-sidebar__icon">{Icon && <Icon />}</span>
                    <span className="lsf-app-shell-sidebar__label">{t(item.labelKey)}</span>
                  </NavLink>
                </div>
              );
            }

            const expanded = expandedGroups[group.key] === true;
            const SectionIcon = group.icon;
            return (
              <div key={group.key} className="lsf-app-shell-sidebar__group">
                <Button
                  variant="neutral"
                  look="ghost"
                  size="small"
                  className={`lsf-app-shell-sidebar__group-toggle${groupActive ? " lsf-app-shell-sidebar__group-toggle_active" : ""}`}
                  aria-expanded={expanded}
                  onClick={() => toggleGroup(group.key)}
                  leading={SectionIcon ? <SectionIcon /> : undefined}
                  trailing={
                    <IconChevronDown
                      className={`lsf-app-shell-sidebar__chevron${expanded ? " lsf-app-shell-sidebar__chevron_open" : ""}`}
                    />
                  }
                >
                  <span className="lsf-app-shell-sidebar__label">{t(group.labelKey)}</span>
                </Button>
                {expanded && (
                  <ul className="lsf-app-shell-sidebar__subitems">
                    {group.items.map((item) => {
                      const Icon = item.icon ?? SectionIcon;
                      const active = isNavItemActive(location.pathname, item.path);
                      return (
                        <li key={item.key}>
                          <NavLink
                            to={item.path}
                            exact={item.path === "/"}
                            className={`lsf-app-shell-sidebar__link lsf-app-shell-sidebar__sublink${
                              active ? " lsf-app-shell-sidebar__link_active" : ""
                            }`}
                            data-external
                          >
                            <span className="lsf-app-shell-sidebar__icon">{Icon && <Icon />}</span>
                            <span className="lsf-app-shell-sidebar__label">{t(item.labelKey)}</span>
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </nav>
      <div className="lsf-app-shell-sidebar__footer">
        <Button
          variant="neutral"
          look="ghost"
          size="small"
          className="lsf-app-shell-sidebar__collapse-button"
          onClick={toggleCollapsed}
          aria-label={t(effectiveCollapsed ? "shell.expandMenu" : "shell.collapseMenu")}
          tooltip={effectiveCollapsed ? t("shell.expandMenu") : undefined}
          leading={effectiveCollapsed ? <IconExpand /> : <IconCollapse />}
        >
          {effectiveCollapsed ? null : <span className="lsf-app-shell-sidebar__label">{t("shell.collapseMenu")}</span>}
        </Button>
      </div>
    </aside>
  );
};
