import type { MessageKey } from "../zh-CN";

export const shell = {
  "shell.mainNavAria": "Main navigation",
  "shell.expandMenu": "Expand menu",
  "shell.collapseMenu": "Collapse menu",
  "shell.breadcrumbsAria": "Breadcrumbs",
  "shell.tasksComingSoon": "Task center coming soon",
  "shell.tasksAria": "Task center (coming soon)",
  "shell.keyboardShortcuts": "Keyboard Shortcuts",
  "shell.openAccountMenu": "Open account menu",
  "shell.closeAccountMenu": "Close account menu",
  "shell.newsletterAria": "Newsletter sign-up",
} satisfies Record<Extract<MessageKey, `shell.${string}`>, string>;
