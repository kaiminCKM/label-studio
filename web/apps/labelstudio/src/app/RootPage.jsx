import { AppShell } from "../components/AppShell/AppShell";
import { ThemeController } from "../components/Theme/ThemeController";
import { ProjectRoutes } from "../routes/ProjectRoutes";
import { useOrgValidation } from "../hooks/useOrgValidation";

export const RootPage = ({ content }) => {
  useOrgValidation();

  return (
    <ThemeController>
      <AppShell>
        <ProjectRoutes content={content} />
      </AppShell>
    </ThemeController>
  );
};
