import type { FC } from "react";
import { useT } from "@humansignal/core";
import { cn } from "../../utils/bem";

import "./TimeDurationControl.prefix.css";
import { TimeBox } from "./TimeBox";

export interface TimerProps {
  isSidepanel: boolean | undefined;
  startTime: number;
  endTime: number | undefined;
  minTime: number;
  maxTime: number | undefined;
  currentTime?: number;
  startTimeReadonly?: boolean;
  endTimeReadonly?: boolean;
  onChangeStartTime?: (value: number) => void;
  onChangeEndTime?: (value: number) => void;
  showDuration?: boolean;
  showLabels?: boolean;
}

export const TimeDurationControl: FC<TimerProps> = ({
  isSidepanel = false,
  startTime,
  endTime = 0,
  minTime,
  maxTime = 0,
  currentTime,
  startTimeReadonly = false,
  endTimeReadonly = false,
  onChangeStartTime,
  onChangeEndTime,
  showDuration = false,
  showLabels = false,
}) => {
  const t = useT();
  const _currentTime = !currentTime ? startTime : currentTime;

  const handleChangeCurrentTime = (value: number) => {
    if (value >= minTime && value <= maxTime && value <= endTime) onChangeStartTime?.(value);
  };

  const handleChangeEndTime = (value: number) => {
    if (value >= minTime && value <= maxTime && value >= _currentTime) onChangeEndTime?.(value);
  };

  return (
    <div className={cn("timer-duration-control").toClassName()}>
      <TimeBox
        sidepanel={isSidepanel}
        readonly={startTimeReadonly}
        value={_currentTime}
        onChange={handleChangeCurrentTime}
        label={showLabels ? t("editor.panels.start") : undefined}
        data-testid="timebox-current-time"
      />
      <TimeBox
        sidepanel={isSidepanel}
        readonly={endTimeReadonly}
        value={endTime}
        onChange={handleChangeEndTime}
        data-testid="timebox-end-time"
        label={showLabels ? t("editor.panels.end") : undefined}
      />
      {showDuration && (
        <TimeBox
          sidepanel={isSidepanel}
          readonly={true}
          value={endTime - startTime}
          onChange={() => {}}
          data-testid="timebox-duration-time"
          label={showLabels ? t("editor.panels.duration") : undefined}
        />
      )}
    </div>
  );
};
