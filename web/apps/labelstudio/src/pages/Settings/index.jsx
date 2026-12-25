import { t, useT } from "@humansignal/core";
import { SidebarMenu } from "../../components/SidebarMenu/SidebarMenu";
import { WebhookPage } from "../WebhookPage/WebhookPage";
import { DangerZone } from "./DangerZone";
import { GeneralSettings } from "./GeneralSettings";
import { AnnotationSettings } from "./AnnotationSettings";
import { LabelingSettings } from "./LabelingSettings";
import { MachineLearningSettings } from "./MachineLearningSettings/MachineLearningSettings";
import { PredictionsSettings } from "./PredictionsSettings/PredictionsSettings";
import { StorageSettings } from "./StorageSettings/StorageSettings";
import "./settings.prefix.css";

export const MenuLayout = ({ children, ...routeProps }) => {
  const t = useT();

  return (
    <SidebarMenu
      menuItems={[
        [GeneralSettings.path, t("settings.menu.general")],
        [LabelingSettings.path, t("settings.menu.labelingInterface")],
        [AnnotationSettings.path, t("settings.menu.annotation")],
        [MachineLearningSettings.path, t("settings.menu.model")],
        [PredictionsSettings.path, t("settings.menu.predictions")],
        [StorageSettings.path, t("settings.menu.cloudStorage")],
        [WebhookPage.path, t("settings.menu.webhooks")],
        [DangerZone.path, t("settings.menu.dangerZone")],
      ]}
      path={routeProps.match.url}
      children={children}
    />
  );
};

const pages = {
  AnnotationSettings,
  LabelingSettings,
  MachineLearningSettings,
  PredictionsSettings,
  StorageSettings,
  WebhookPage,
  DangerZone,
};

export const SettingsPage = {
  title: () => t("settings.menu.settings"),
  path: "/settings",
  exact: true,
  layout: MenuLayout,
  component: GeneralSettings,
  pages,
};
