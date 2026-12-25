import { useEffect, useMemo } from "react";
import { observer } from "mobx-react";
import { Button, Tooltip } from "@humansignal/ui";
import { CaretLeftIcon, CaretRightIcon } from "@humansignal/icons";
import { useT } from "@humansignal/core";
import { cn } from "../../utils/bem";
import { FF_LEAP_1173, isFF } from "../../utils/feature-flags";
import { guidGenerator } from "../../utils/unique";
import { isDefined } from "../../utils/utilities";
import "./CurrentTask.prefix.css";

// Manager roles that can force-skip unskippable tasks (OW=Owner, AD=Admin, MA=Manager)
const MANAGER_ROLES = ["OW", "AD", "MA"];

export const CurrentTask = observer(({ store }) => {
  const t = useT();
  useEffect(() => {
    store.commentStore.setAddedCommentThisSession(false);
  }, []);

  const historyEnabled = store.hasInterface("topbar:prevnext");
  const showCounter = store.hasInterface("topbar:task-counter");

  const task = store.task;
  const isEnterprise = window.APP_SETTINGS?.billing?.enterprise;
  const skipDisabled = isEnterprise ? task?.allow_skip === false : false;
  const userRole = window.APP_SETTINGS?.user?.role;
  const hasForceSkipPermission = MANAGER_ROLES.includes(userRole);
  const canSkipOrPostpone = !skipDisabled || hasForceSkipPermission;

  // Check if user has submitted an annotation (pk is defined means annotation is in database)
  const hasSubmittedAnnotation = isDefined(store.annotationStore.selected.pk);

  // If task cannot be skipped and user doesn't have force_skip, also disable postpone
  // Note: store.hasInterface("postpone") is set by lsf-sdk based on task.allow_postpone from API
  const canPostpone =
    !hasSubmittedAnnotation &&
    !store.canGoNextTask &&
    (!isFF(FF_LEAP_1173) || store.hasInterface("skip")) &&
    !store.hasInterface("review") &&
    store.hasInterface("postpone") &&
    canSkipOrPostpone;

  // For unskippable tasks, force user to submit annotation before navigating
  // Block both history navigation (next task) and postpone if no annotation submitted
  const requiresAnnotationSubmission = skipDisabled && !hasForceSkipPermission && !hasSubmittedAnnotation;
  const canNavigateNext = store.canGoNextTask && !requiresAnnotationSubmission;
  const canPostponeTask = canPostpone && !requiresAnnotationSubmission;

  // Memoized messages for previous button
  const prevButtonMessage = useMemo(() => {
    return !store.canGoPrevTask ? t("editor.actions.noPreviousTask") : t("editor.actions.previousTask");
  }, [store.canGoPrevTask, t]);

  // Memoized messages for next button
  const nextButtonMessage = useMemo(() => {
    if (requiresAnnotationSubmission) {
      return t("editor.actions.submitToContinue");
    }
    if (canNavigateNext) {
      return t("editor.actions.nextTask");
    }
    if (canPostponeTask) {
      return t("editor.actions.postponeTask");
    }
    if (!canSkipOrPostpone) {
      return t("editor.actions.cannotPostpone");
    }
    return t("editor.actions.noNextTaskAvailable");
  }, [requiresAnnotationSubmission, canNavigateNext, canPostponeTask, canSkipOrPostpone, t]);

  return (
    <div className={cn("bottombar").elem("section").toClassName()}>
      <div className={cn("current-task").mod({ "with-history": historyEnabled }).toClassName()}>
        <div className={cn("current-task").elem("task-id").toClassName()}>
          {store.task.id ?? guidGenerator()}
          {historyEnabled && showCounter && (
            <div className={cn("current-task").elem("task-count").toClassName()}>
              {t("editor.toolbar.taskCounter", { position: store.queuePosition, total: store.queueTotal })}
            </div>
          )}
        </div>
        {historyEnabled && (
          <div className={cn("current-task").elem("history-controls").mod({ newui: true }).toClassName()}>
            <Tooltip title={prevButtonMessage}>
              <Button
                data-testid="prev-task"
                aria-label={prevButtonMessage}
                look="ghost"
                disabled={!historyEnabled || !store.canGoPrevTask}
                onClick={store.prevTask}
                variant="neutral"
                leading={<CaretLeftIcon size={24} />}
                size="small"
              />
            </Tooltip>
            <Tooltip title={nextButtonMessage}>
              <Button
                data-testid="next-task"
                aria-label={nextButtonMessage}
                look="ghost"
                disabled={!canNavigateNext && !canPostponeTask}
                onClick={canNavigateNext ? store.nextTask : store.postponeTask}
                variant={!canNavigateNext && canPostponeTask ? "primary" : "neutral"}
                leading={<CaretRightIcon size={24} />}
                size="small"
              />
            </Tooltip>
          </div>
        )}
      </div>
    </div>
  );
});
