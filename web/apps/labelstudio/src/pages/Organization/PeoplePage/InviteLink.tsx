import { Button, ModalWindow, Typography, Input } from "@humansignal/ui";
import { Space } from "@humansignal/ui";
import { cn } from "apps/labelstudio/src/utils/bem";
import { API } from "apps/labelstudio/src/providers/ApiProvider";
import { useAtomValue } from "jotai";
import { atomWithQuery } from "jotai-tanstack-query";
import { useCallback, useEffect, useState } from "react";
import { useT } from "@humansignal/core";

const linkAtom = atomWithQuery(() => ({
  queryKey: ["invite-link"],
  async queryFn() {
    // called only once when the component is rendered on page reload
    // will also be reset when called `refetch()` on the Reset button
    const result = await API.invoke("resetInviteLink");
    return location.origin + result.invite_url;
  },
}));

export function InviteLink({
  opened,
  onOpened,
  onClosed,
}: {
  opened: boolean;
  onOpened?: () => void;
  onClosed?: () => void;
}) {
  useEffect(() => {
    if (opened) onOpened?.();
  }, [opened]);

  const t = useT();

  return (
    <ModalWindow
      open={opened}
      onOpenChange={(open) => !open && onClosed?.()}
      title={t("organization.people.inviteMembers")}
      size="medium"
      footer={opened && <InvitationFooter />}
      dataTestId="invite-link-modal"
    >
      {opened && <InvitationModal />}
    </ModalWindow>
  );
}

const InvitationModal = () => {
  const t = useT();
  const { data: link } = useAtomValue(linkAtom);
  return (
    <div className={cn("invite").toClassName()}>
      <Input value={link} aria-label={t("organization.people.inviteLinkAria")} readOnly />
      <Typography size="small" className="text-neutral-content-subtler mt-base mb-wider">
        {t("organization.people.inviteDescription")}{" "}
        <a
          href="https://labelstud.io/guide/signup.html"
          target="_blank"
          rel="noreferrer"
          className="hover:underline"
          onClick={() =>
            __lsa("docs.organization.add_people.learn_more", {
              href: "https://labelstud.io/guide/signup.html",
            })
          }
        >
          {t("organization.people.learnMore")}
        </a>
        .
      </Typography>
    </div>
  );
};

const InvitationFooter = () => {
  const t = useT();
  const { copyText, copied } = useTextCopy();
  const { refetch, data: link } = useAtomValue(linkAtom);

  return (
    <Space spread>
      <Space>
        <Button
          variant="negative"
          look="outlined"
          className="w-[170px]"
          onClick={() => refetch()}
          aria-label={t("organization.people.refreshInviteLinkAria")}
        >
          {t("organization.people.resetLink")}
        </Button>
      </Space>
      <Space>
        <Button
          variant={copied ? "positive" : "primary"}
          className="w-[170px]"
          onClick={() => copyText(link!)}
          aria-label={t("organization.people.copyInviteLinkAria")}
        >
          {copied ? t("organization.people.copied") : t("organization.people.copyLink")}
        </Button>
      </Space>
    </Space>
  );
};

function useTextCopy() {
  const [copied, setCopied] = useState(false);

  const copyText = useCallback((value: string) => {
    setCopied(true);
    navigator.clipboard.writeText(value ?? "");
    setTimeout(() => setCopied(false), 1500);
  }, []);

  return { copied, copyText };
}
