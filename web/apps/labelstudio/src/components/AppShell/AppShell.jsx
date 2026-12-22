import { Menubar } from "../Menubar/Menubar";
import { useFixedLocation } from "../../providers/RoutesProvider";
import { AppSidebar } from "./AppSidebar";
import { AppTopbar } from "./AppTopbar";
import "./AppShell.prefix.css";

const PROJECT_PATH = /^\/projects\/\d+(\/|$)/;

export const AppShell = ({ children }) => {
  const location = useFixedLocation();
  const pinned = localStorage.getItem("sidebar-pinned") === "true";
  const opened = pinned && localStorage.getItem("sidebar-opened") === "true";

  if (PROJECT_PATH.test(location.pathname)) {
    return (
      <Menubar
        enabled={true}
        defaultOpened={opened}
        defaultPinned={pinned}
        onSidebarToggle={(visible) => localStorage.setItem("sidebar-opened", visible)}
        onSidebarPin={(sidebarPinned) => localStorage.setItem("sidebar-pinned", sidebarPinned)}
      >
        {children}
      </Menubar>
    );
  }

  return (
    <div className="lsf-app-shell">
      <AppSidebar />
      <div className="lsf-app-shell__main">
        <AppTopbar />
        <main className="lsf-app-shell__content">{children}</main>
      </div>
    </div>
  );
};
