import { ArrowsLeftRightIcon } from "@humansignal/icons";
import { t } from "@humansignal/core";
import type { AvatarBadgeProps } from "@humansignal/ui";

/**
 * Translation keys for the 2-char `acting_role` codes the backend stores on annotation history rows
 * when a user performs an action while acting as another role ("Act as").
 * Unknown / empty codes resolve to `null` so nothing is rendered for them.
 */
const ACTING_ROLE_TITLE_KEYS: Record<string, string> = {
  AN: "editor.toolbar.actingAsAnnotator",
  RE: "editor.toolbar.actingAsReviewer",
  MA: "editor.toolbar.actingAsManager",
  AD: "editor.toolbar.actingAsAdministrator",
};

export const actingRoleLabel = (code?: string | null): string | null => {
  const titleKey = code ? ACTING_ROLE_TITLE_KEYS[code] : undefined;
  return titleKey ? t(titleKey) : null;
};

/** Badge colors follow the role colors of the Act as switcher (annotator blue, reviewer plum, manager kale, administrator blueberry). */
const ACTING_ROLE_VARIANTS: Record<string, "primary" | "plum" | "kale" | "blueberry"> = {
  AN: "primary",
  RE: "plum",
  MA: "kale",
  AD: "blueberry",
};

/** Avatar badge for a history row made while acting as another role; null for normal work and unknown codes. */
export const actingRoleBadge = (code?: string | null): AvatarBadgeProps | null => {
  const label = actingRoleLabel(code);
  if (!label || !code) return null;
  return {
    label,
    description: /^Acting\b/.test(label) ? label.replace(/^Acting/, "acting") : label,
    "data-testid": "history-acting-role",
    variant: ACTING_ROLE_VARIANTS[code],
    position: "topLeft",
    shape: "pill",
    icon: <ArrowsLeftRightIcon />,
  };
};
