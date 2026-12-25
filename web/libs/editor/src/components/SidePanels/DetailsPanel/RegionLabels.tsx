import type { FC } from "react";
import { observer } from "mobx-react";
import { useT } from "@humansignal/core";

import { cn } from "../../../utils/bem";

export const RegionLabels: FC<{ region: LSFRegion }> = observer(({ region }) => {
  const t = useT();
  const labelsInResults = region.labelings.map((result: any) => result.selectedLabels || []);
  const labels: any[] = [].concat(...labelsInResults);

  if (!labels.length) {
    return <div className={cn("labels-list").toClassName()}>{region.noLabelView || t("editor.toolbar.noLabel")}</div>;
  }

  return (
    <div className={cn("labels-list").toClassName()}>
      {labels.map((label, index) => {
        const color = label.background || "#000000";

        return [
          index ? ", " : null,
          <span key={label.id} style={{ color }}>
            {label.value}
          </span>,
        ];
      })}
    </div>
  );
});
