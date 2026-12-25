import { Button } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { cn } from "apps/labelstudio/src/utils/bem";
import type { FC } from "react";
import "./EmptyList.prefix.css";
import { HeidiAi } from "apps/labelstudio/src/assets/images";

export const EmptyList: FC = () => {
  const t = useT();

  return (
    <div className={cn("empty-models-list").toClassName()}>
      <div className={cn("empty-models-list").elem("content").toClassName()}>
        <div className={cn("empty-models-list").elem("heidy").toClassName()}>
          <HeidiAi />
        </div>
        <div className={cn("empty-models-list").elem("title").toClassName()}>{t("organization.models.emptyTitle")}</div>
        <div className={cn("empty-models-list").elem("caption").toClassName()}>
          {t("organization.models.emptyCaption")}
        </div>
        <Button aria-label={t("organization.models.createAria")}>{t("organization.models.emptyTitle")}</Button>
      </div>
    </div>
  );
};
