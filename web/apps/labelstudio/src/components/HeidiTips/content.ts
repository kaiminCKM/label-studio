import { t } from "@humansignal/core";
import type { TipLinkParams, TipsCollection } from "./types";

const projectCreationParams = (treatment: string): TipLinkParams => ({
  experiment: "project_creation_tip",
  treatment,
});

const organizationPageParams = (treatment: string): TipLinkParams => ({
  experiment: "organization_page_tip",
  treatment,
});

const projectSettingsParams = (treatment: string): TipLinkParams => ({
  experiment: "project_settings_tip",
  treatment,
});

export const getDefaultTipsCollection = (): TipsCollection => ({
  projectCreation: [
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectCreation.0.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/manage_projects#Create-workspaces-to-organize-projects",
        params: projectCreationParams("find_and_manage_projects"),
      },
    },
    {
      title: t("ui.heidiTips.projectCreation.1.title"),
      content: t("ui.heidiTips.projectCreation.1.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/manage_projects#Add-or-remove-members-to-a-workspace",
        params: projectCreationParams("faster_provisioning"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectCreation.2.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/dashboard_annotator",
        params: projectCreationParams("annotator_dashboard"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectCreation.3.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/manage_users#Roles-in-Label-Studio-Enterprise",
        params: projectCreationParams("access_to_projects"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectCreation.4.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://labelstud.io/guide/setup",
        params: projectCreationParams("templates"),
      },
    },
    {
      title: t("ui.heidiTips.projectCreation.5.title"),
      content: t("ui.heidiTips.projectCreation.5.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.projectCreation.5.link"),
        url: "https://labelstud.io/templates/gallery_generative_ai",
        params: projectCreationParams("genai_templates"),
      },
    },
  ],
  organizationPage: [
    {
      title: t("ui.heidiTips.organizationPage.0.title"),
      content: t("ui.heidiTips.organizationPage.0.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/manage_users#Roles-in-Label-Studio-Enterprise",
        params: organizationPageParams("team_growing"),
      },
    },
    {
      title: t("ui.heidiTips.organizationPage.1.title"),
      content: t("ui.heidiTips.organizationPage.1.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/auth_setup",
        params: organizationPageParams("enable_sso"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.organizationPage.2.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://humansignal.com/pricing/",
        params: organizationPageParams("starter_cloud_live"),
      },
    },
    {
      title: t("ui.heidiTips.organizationPage.3.title"),
      content: t("ui.heidiTips.organizationPage.3.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/setup_project#Set-up-annotation-settings-for-your-project",
        params: organizationPageParams("automate_distribution"),
      },
    },
    {
      title: t("ui.heidiTips.organizationPage.4.title"),
      content: t("ui.heidiTips.organizationPage.4.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.organizationPage.4.link"),
        url: "https://label-studio.slack.com",
        params: organizationPageParams("share_knowledge"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.organizationPage.5.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.organizationPage.5.link"),
        url: "https://labelstud.io/integrations/",
        params: organizationPageParams("integration_points"),
      },
    },
  ],
  projectSettings: [
    {
      title: t("ui.heidiTips.projectSettings.0.title"),
      content: t("ui.heidiTips.projectSettings.0.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://aws.amazon.com/marketplace/pp/prodview-wjac3msf77tny",
        params: projectSettingsParams("aws_marketplace"),
      },
    },
    {
      title: t("ui.heidiTips.projectSettings.1.title"),
      content: t("ui.heidiTips.projectSettings.1.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/prompts_overview#Auto-labeling-with-Prompts",
        params: projectSettingsParams("auto_labeling"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectSettings.2.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://docs.humansignal.com/guide/quality",
        params: projectSettingsParams("quality_and_agreement"),
      },
    },
    {
      title: t("ui.heidiTips.projectSettings.3.title"),
      content: t("ui.heidiTips.projectSettings.3.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://humansignal.com/evals/",
        params: projectSettingsParams("evals"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectSettings.4.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://humansignal.com/platform/",
        params: projectSettingsParams("infrastructure_and_upgrades"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectSettings.5.content"),
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://humansignal.com/pricing/",
        params: projectSettingsParams("starter_cloud_live"),
      },
    },
    {
      title: t("ui.heidiTips.didYouKnow"),
      content: t("ui.heidiTips.projectSettings.6.content"),
      closable: true,
      link: {
        label: t("ui.heidiTips.learnMore"),
        url: "https://labelstud.io/guide/ml",
        params: projectSettingsParams("connect_ml_models"),
      },
    },
  ],
});
