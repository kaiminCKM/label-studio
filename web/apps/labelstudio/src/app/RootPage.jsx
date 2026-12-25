import { AppShell } from "../components/AppShell/AppShell";
import { ThemeController } from "../components/Theme/ThemeController";
import { LanguageController } from "../components/Language/LanguageController";
import { SharedPreferencesController } from "../components/Language/SharedPreferencesController";
import { ProjectRoutes } from "../routes/ProjectRoutes";
import { useOrgValidation } from "../hooks/useOrgValidation";

export const RootPage = ({ content }) => {
  useOrgValidation();

  return (
    <SharedPreferencesController>
      <ThemeController>
        <LanguageController>
          <AppShell>
            <ProjectRoutes content={content} />
          </AppShell>
        </LanguageController>
      </ThemeController>
    </SharedPreferencesController>
  );
};
