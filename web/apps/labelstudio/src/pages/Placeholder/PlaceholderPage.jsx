import { EmptyState } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { IconFolderOpen } from "@humansignal/icons";

export const PlaceholderPage = () => {
  const t = useT();

  return (
    <div className="lsf-app-shell-placeholder">
      <EmptyState
        size="medium"
        variant="neutral"
        icon={<IconFolderOpen />}
        title={t("projects.placeholder.title")}
        description={t("projects.placeholder.description")}
      />
    </div>
  );
};
