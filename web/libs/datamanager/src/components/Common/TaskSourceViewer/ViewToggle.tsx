import { SegmentedControl } from "@humansignal/ui";
import { useT } from "@humansignal/core";

export type ViewMode = "code" | "interactive";

interface ViewToggleProps {
  /** Current view mode (code or interactive) */
  view: ViewMode;
  /** Callback when view mode changes */
  onViewChange: (view: ViewMode) => void;
  /** Additional CSS class */
  className?: string;
}

/**
 * ViewToggle - Controls for switching between Code and Interactive view modes
 */
export const ViewToggle = ({ view, onViewChange, className }: ViewToggleProps) => {
  const t = useT();

  return (
    <SegmentedControl
      size="small"
      className={className}
      aria-label={t("datamanager.source.viewMode")}
      selectedOption={view}
      onChange={(newValue) => onViewChange(newValue as ViewMode)}
      options={[
        { value: "interactive", label: t("datamanager.source.interactive") },
        { value: "code", label: t("datamanager.source.code") },
      ]}
    />
  );
};
