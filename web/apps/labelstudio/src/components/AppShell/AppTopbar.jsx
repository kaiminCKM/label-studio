import { useState } from "react";
import { AppDoorIcon, AppPersonInCircleIcon, IconBell, IconHotkeys } from "@humansignal/icons";
import { Avatar, Button, Dropdown } from "@humansignal/ui";
import { useAuth } from "@humansignal/core/providers/AuthProvider";
import { useT } from "@humansignal/core";
import { pages } from "@humansignal/app-common";
import { HotkeyHelpDialog } from "@humansignal/app-common/pages/AccountSettings/sections/Hotkeys/Help";
import { HOTKEY_SECTIONS } from "@humansignal/app-common/pages/AccountSettings/sections/Hotkeys/defaults";
import { useContextComponent } from "../../providers/RoutesProvider";
import { cn } from "../../utils/bem";
import { absoluteURL, isDefined } from "../../utils/helpers";
import { Menu } from "../Menu/Menu";
import { AppBreadcrumbs } from "./AppBreadcrumbs";
import { ThemeSubmenu } from "../AccountMenu/ThemeSubmenu";
import { LanguageSubmenu } from "../AccountMenu/LanguageSubmenu";

const HOTKEY_HELP_SECTIONS = HOTKEY_SECTIONS.map((section) => section.id);

export const AppTopbar = () => {
  const t = useT();
  const { user, isLoading } = useAuth();
  const { ContextComponent, contextProps } = useContextComponent();
  const [hotkeyHelpOpen, setHotkeyHelpOpen] = useState(false);
  const [accountMenuOpened, setAccountMenuOpened] = useState(false);
  const showNewsletterDot = !isDefined(user?.allow_newsletters);

  return (
    <header className="lsf-app-shell-topbar">
      <div className="lsf-app-shell-topbar__left">
        <AppBreadcrumbs />
      </div>
      <div className="lsf-app-shell-topbar__right">
        {ContextComponent && (
          <div className="lsf-app-shell-topbar__context">
            <ContextComponent {...(contextProps ?? {})} />
          </div>
        )}
        <Button
          variant="neutral"
          look="outlined"
          tooltip={t("shell.keyboardShortcuts")}
          data-testid="hotkeys-button"
          size="small"
          onClick={() => setHotkeyHelpOpen(true)}
          icon={<IconHotkeys />}
        />
        <HotkeyHelpDialog open={hotkeyHelpOpen} onOpenChange={setHotkeyHelpOpen} sections={HOTKEY_HELP_SECTIONS} />
        <Button
          variant="neutral"
          look="ghost"
          size="small"
          tooltip={t("shell.tasksComingSoon")}
          aria-label={t("shell.tasksAria")}
          icon={<IconBell />}
        />
        <Dropdown.Trigger
          align="right"
          onToggle={setAccountMenuOpened}
          content={
            <Menu>
              <Menu.Item
                icon={<AppPersonInCircleIcon />}
                label={t("account.settings")}
                href={pages.AccountSettingsPage.path}
              />
              <ThemeSubmenu />
              <LanguageSubmenu />
              <Menu.Item
                icon={<AppDoorIcon />}
                label={t("account.logout")}
                href={absoluteURL("/logout")}
                data-external
                onClick={(e) => {
                  const form = document.getElementById("logout-form");
                  if (form) {
                    e.preventDefault();
                    form.submit();
                  }
                }}
              />
              {showNewsletterDot && (
                <>
                  <Menu.Divider />
                  <Menu.Item className={cn("newsletter-menu-item").toClassName()} href={pages.AccountSettingsPage.path}>
                    <span>{t("account.newsletter")}</span>
                    <span className={cn("newsletter-menu-badge").toClassName()} />
                  </Menu.Item>
                </>
              )}
            </Menu>
          }
        >
          <div title={user?.email} className="lsf-app-shell-topbar__user">
            <Button
              type="button"
              variant="neutral"
              look="ghost"
              aria-label={t(accountMenuOpened ? "shell.closeAccountMenu" : "shell.openAccountMenu")}
              aria-haspopup="menu"
              aria-expanded={accountMenuOpened}
            >
              <Avatar
                size="large"
                user={user}
                isInProgress={isLoading}
                indicator={showNewsletterDot && { variant: "primary", label: t("shell.newsletterAria") }}
              />
            </Button>
          </div>
        </Dropdown.Trigger>
      </div>
    </header>
  );
};
