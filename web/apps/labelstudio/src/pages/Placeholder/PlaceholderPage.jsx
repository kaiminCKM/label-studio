import { EmptyState } from "@humansignal/ui";
import { IconFolderOpen } from "@humansignal/icons";

export const PlaceholderPage = () => (
  <div className="lsf-app-shell-placeholder">
    <EmptyState
      size="medium"
      variant="neutral"
      icon={<IconFolderOpen />}
      title="功能建设中"
      description="该功能将在后续版本开放，敬请期待。"
    />
  </div>
);
