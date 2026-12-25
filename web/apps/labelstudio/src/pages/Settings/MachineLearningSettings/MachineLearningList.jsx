import { formatDistanceToNow, format, parseISO } from "date-fns";
import { enUS as dateEnUS, zhCN as dateZhCN } from "date-fns/locale";
import { getLocale, useT } from "@humansignal/core";
import { useCallback, useContext, useState } from "react";

import truncate from "truncate-middle";
import { Menu } from "../../../components";
import { Button, ConfirmDialog, Dropdown } from "@humansignal/ui";
import { Oneof } from "../../../components/Oneof/Oneof";
import { IconEllipsis } from "@humansignal/icons";
import { Tooltip } from "@humansignal/ui";
import { ApiContext } from "../../../providers/ApiProvider";
import { cn } from "../../../utils/bem";

import "./MachineLearningList.prefix.css";

export const MachineLearningList = ({ backends, fetchBackends, onEdit, onTestRequest, onStartTraining }) => {
  const api = useContext(ApiContext);

  const onDeleteModel = useCallback(
    async (backend) => {
      await api.callApi("deleteMLBackend", {
        params: {
          pk: backend.id,
        },
      });
      await fetchBackends();
    },
    [fetchBackends, api],
  );

  return (
    <div>
      {backends.map((backend) => (
        <BackendCard
          key={backend.id}
          backend={backend}
          onStartTrain={onStartTraining}
          onDelete={onDeleteModel}
          onEdit={onEdit}
          onTestRequest={onTestRequest}
        />
      ))}
    </div>
  );
};

const BackendCard = ({ backend, onStartTrain, onEdit, onDelete, onTestRequest }) => {
  const t = useT();
  // The backend to delete once confirmed; the card's menu closes as soon as Delete is used.
  const [pendingDelete, setPendingDelete] = useState(null);
  const confirmDelete = setPendingDelete;

  const rootClass = cn("backend-card");

  return (
    <div className={rootClass.toClassName()}>
      <div className={rootClass.elem("title-container").toClassName()}>
        <div>
          <BackendState backend={backend} />
          <div className={rootClass.elem("title").toClassName()}>{backend.title}</div>
        </div>

        <div className={rootClass.elem("menu").toClassName()}>
          <Dropdown.Trigger
            align="right"
            content={
              <Menu size="medium" contextual>
                <Menu.Item onClick={() => onEdit(backend)}>{t("settings.model.menu.edit")}</Menu.Item>
                <Menu.Item onClick={() => onTestRequest(backend)}>{t("settings.model.menu.sendTestRequest")}</Menu.Item>
                <Menu.Item onClick={() => onStartTrain(backend)}>{t("settings.model.menu.startTraining")}</Menu.Item>
                <Menu.Divider />
                <Menu.Item onClick={() => confirmDelete(backend)} isDangerous>
                  {t("settings.model.menu.delete")}
                </Menu.Item>
              </Menu>
            }
          >
            <Button look="ghost" size="small" className="!p-0" aria-label={t("settings.model.menu.aria")}>
              <IconEllipsis />
            </Button>
          </Dropdown.Trigger>
        </div>
      </div>

      <div className={rootClass.elem("meta").toClassName()}>
        <div className={rootClass.elem("group").toClassName()}>{truncate(backend.url, 20, 10, "...")}</div>
        <div className={rootClass.elem("group").toClassName()}>
          <Tooltip title={format(parseISO(backend.created_at), "yyyy-MM-dd HH:mm:ss")}>
            <span>
              {t("settings.model.created")}&nbsp;
              {formatDistanceToNow(parseISO(backend.created_at), {
                addSuffix: true,
                locale: getLocale() === "zh-CN" ? dateZhCN : dateEnUS,
              })}
            </span>
          </Tooltip>
        </div>
      </div>
      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t("settings.model.deleteBackendTitle")}
        buttonLook="destructive"
        onOk={() => onDelete?.(pendingDelete)}
      >
        {t("settings.model.confirmIrreversible")}
      </ConfirmDialog>
    </div>
  );
};

const BackendState = ({ backend }) => {
  const t = useT();
  const { state } = backend;

  return (
    <div className={cn("ml").elem("status").toClassName()}>
      <span className={cn("ml").elem("indicator").mod({ state }).toClassName()} />
      <Oneof value={state} className={cn("ml").elem("status-label").toClassName()}>
        <span case="DI">{t("settings.model.state.DI")}</span>
        <span case="CO">{t("settings.model.state.CO")}</span>
        <span case="ER">{t("settings.model.state.ER")}</span>
        <span case="TR">{t("settings.model.state.TR")}</span>
        <span case="PR">{t("settings.model.state.PR")}</span>
      </Oneof>
    </div>
  );
};
