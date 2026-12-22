import { AppShell } from "../components/AppShell/AppShell";
import { ProjectRoutes } from "../routes/ProjectRoutes";
import { useOrgValidation } from "../hooks/useOrgValidation";

export const RootPage = ({ content }) => {
  useOrgValidation();

  return (
    <AppShell>
      <ProjectRoutes content={content} />
    </AppShell>
  );
};
