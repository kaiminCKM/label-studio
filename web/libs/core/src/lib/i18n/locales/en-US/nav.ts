import type { MessageKey } from "../zh-CN";

export const nav = {
  "nav.section.home": "Home",
  "nav.section.data": "Data Sources",
  "nav.section.models": "Models",
  "nav.section.deliveries": "Dataset Delivery",
  "nav.section.system": "System Management",
  "nav.item.home": "Home",
  "nav.item.projects": "Projects",
  "nav.item.models": "Model Repository",
  "nav.item.deliveries": "Deliveries",
  "nav.item.users": "Users",
  "nav.item.roles": "Roles",
  "nav.item.menus": "Menus",
} satisfies Record<Extract<MessageKey, `nav.${string}`>, string>;
