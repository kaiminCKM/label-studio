import { Button, ModalWindow } from "@humansignal/ui";
import { useCallback, useMemo, useState } from "react";
import { t, useT, useUpdatePageTitle } from "@humansignal/core";
import { HeidiTips } from "../../../components/HeidiTips/HeidiTips";
import { Space } from "../../../components/Space/Space";
import { cn } from "../../../utils/bem";
import { FF_AUTH_TOKENS, FF_LSDV_E_297, isFF } from "../../../utils/feature-flags";
import "./PeopleInvitation.prefix.css";
import { PeopleList } from "./PeopleList";
import "./PeoplePage.prefix.css";
import { TokenSettingsModal } from "@humansignal/app-common/blocks/TokenSettingsModal";
import { IconPlus } from "@humansignal/icons";
import { InviteLink } from "./InviteLink";
import { SelectedUser } from "./SelectedUser";

export const PeoplePage = () => {
  const tr = useT();
  const [tokenSettingsOpen, setTokenSettingsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [invitationOpen, setInvitationOpen] = useState(false);

  useUpdatePageTitle(t("organization.people.title"));

  const selectUser = useCallback(
    (user) => {
      setSelectedUser(user);

      localStorage.setItem("selectedUser", user?.id);
    },
    [setSelectedUser],
  );

  const showApiTokenSettingsModal = useCallback(() => {
    setTokenSettingsOpen(true);
    __lsa("organization.token_settings");
  }, []);

  const defaultSelected = useMemo(() => {
    return localStorage.getItem("selectedUser");
  }, []);

  return (
    <div className={cn("people").toClassName()}>
      <div className={cn("people").elem("controls").toClassName()}>
        <Space spread>
          <Space />

          <Space>
            {isFF(FF_AUTH_TOKENS) && (
              <Button
                look="outlined"
                onClick={showApiTokenSettingsModal}
                aria-label={tr("organization.people.showApiTokensAria")}
              >
                {tr("organization.people.apiTokensSettings")}
              </Button>
            )}
            <Button
              leading={<IconPlus className="!h-4" />}
              onClick={() => setInvitationOpen(true)}
              aria-label={tr("organization.people.inviteNewMemberAria")}
            >
              {tr("organization.people.addMembers")}
            </Button>
          </Space>
        </Space>
      </div>
      <div className={cn("people").elem("content").toClassName()}>
        <PeopleList
          selectedUser={selectedUser}
          defaultSelected={defaultSelected}
          onSelect={(user) => selectUser(user)}
        />

        {selectedUser ? (
          <SelectedUser user={selectedUser} onClose={() => selectUser(null)} />
        ) : (
          isFF(FF_LSDV_E_297) && <HeidiTips collection="organizationPage" />
        )}
      </div>
      <InviteLink
        opened={invitationOpen}
        onClosed={() => {
          console.log("hidden");
          setInvitationOpen(false);
        }}
      />
      <ModalWindow
        open={tokenSettingsOpen}
        onOpenChange={setTokenSettingsOpen}
        title={tr("organization.people.apiTokensSettings")}
        size="small"
        dataTestId="api-token-settings-modal"
      >
        {tokenSettingsOpen && (
          <TokenSettingsModal
            savedMessage={tr("organization.people.apiTokenSettingsSaved")}
            onSaved={() => setTokenSettingsOpen(false)}
          />
        )}
      </ModalWindow>
    </div>
  );
};

PeoplePage.title = () => t("organization.people.title");
PeoplePage.path = "/";
