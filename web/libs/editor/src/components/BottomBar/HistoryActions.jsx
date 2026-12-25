import { observer } from "mobx-react";
import {
  ArrowCounterClockwiseIcon,
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  IconRedo,
  IconReset,
  IconUndo,
} from "@humansignal/icons";
import { Tooltip, Button } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { cn } from "../../utils/bem";
import "./HistoryActions.prefix.css";

export const EditingHistory = observer(({ entity }) => {
  const t = useT();
  const { history } = entity;

  return (
    <div className={cn("history-buttons").toClassName()}>
      <Tooltip title={t("editor.actions.undo")}>
        <Button
          variant="neutral"
          size="small"
          aria-label={t("editor.actions.undo")}
          look="ghost"
          disabled={!history?.canUndo}
          onClick={() => entity.undo()}
          className="aspect-square"
          leading={<ArrowUUpLeftIcon size={24} />}
          data-testid="bottombar-undo-button"
        />
      </Tooltip>
      <Tooltip title={t("editor.actions.redo")}>
        <Button
          variant="neutral"
          size="small"
          look="ghost"
          aria-label={t("editor.actions.redo")}
          disabled={!history?.canRedo}
          onClick={() => entity.redo()}
          className="aspect-square"
          leading={<ArrowUUpRightIcon size={24} />}
          data-testid="bottombar-redo-button"
        />
      </Tooltip>
      <Tooltip title={t("editor.actions.reset")}>
        <Button
          variant="negative"
          look="ghost"
          size="small"
          aria-label={t("editor.actions.reset")}
          disabled={!history?.canUndo}
          onClick={() => history?.reset()}
          className="aspect-square"
          leading={<ArrowCounterClockwiseIcon size={24} />}
          data-testid="bottombar-reset-button"
        />
      </Tooltip>
    </div>
  );
});
