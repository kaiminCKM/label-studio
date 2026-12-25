import { InfoIcon, SlidersHorizontalIcon } from "@humansignal/icons";
import { Button } from "@humansignal/ui";
import { isStarterCloudPlan, useT } from "@humansignal/core";
import { cn } from "../../utils/bem";
import { AutoAcceptToggle } from "../AnnotationTab/AutoAcceptToggle";
import { DynamicPreannotationsToggle } from "../AnnotationTab/DynamicPreannotationsToggle";
import { GroundTruth } from "../CurrentEntity/GroundTruth";
import { EditingHistory } from "./HistoryActions";
import { ProjectCoursesBottomBarButton } from "./ProjectCoursesBottomBarButton";
import "./Actions.prefix.css";

export const Actions = ({ store }) => {
  const t = useT();
  const annotationStore = store.annotationStore;
  const entity = annotationStore.selected;
  const isPrediction = entity?.type === "prediction";
  const isViewAll = annotationStore.viewingAll === true;
  const isBulkMode = !isStarterCloudPlan() && store.hasInterface("annotation:bulk");
  const hideInstructionsForCourses = store.hideInstructionsForCourses === true;
  const showInstructions = store.description && store.hasInterface("instruction") && !hideInstructionsForCourses;

  return (
    <div className={cn("bottombar").elem("section").toClassName()}>
      {!isPrediction && !isViewAll && store.hasInterface("edit-history") && <EditingHistory entity={entity} />}

      <div className={cn("action-buttons").toClassName()}>
        <ProjectCoursesBottomBarButton store={store} />
        {showInstructions && (
          <Button
            type="text"
            aria-label={t("editor.toolbar.instructions")}
            size="small"
            variant="neutral"
            look="ghost"
            tooltip={t("editor.toolbar.showInstructions")}
            onClick={() => store.toggleDescription()}
            className="aspect-square"
            leading={<InfoIcon size={24} />}
            data-testid="bottombar-instructions-button"
          />
        )}
        <Button
          type="text"
          aria-label={t("editor.toolbar.settings")}
          size="small"
          look="ghost"
          variant="neutral"
          onClick={() => store.toggleSettings()}
          tooltip={t("editor.toolbar.settings")}
          className="aspect-square"
          leading={<SlidersHorizontalIcon size={24} />}
          data-testid="bottombar-settings-button"
        />
      </div>

      {store.hasInterface("ground-truth") && !isBulkMode && <GroundTruth entity={entity} />}

      {!isViewAll && (
        <div className={cn("model-actions").toClassName()}>
          <DynamicPreannotationsToggle />
          <AutoAcceptToggle />
        </div>
      )}
    </div>
  );
};
