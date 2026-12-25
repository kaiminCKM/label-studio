import { t, useCopyText, useT } from "@humansignal/core";
import { sameOriginFetch } from "@humansignal/core/lib/api-proxy/same-origin-fetch";
import { ArrowSquareOutIcon, CopyIcon } from "@humansignal/icons";
import { Button, Field, Input, TextArea, Typography } from "@humansignal/ui";
import { atom, useAtomValue } from "jotai";
import { atomWithMutation } from "jotai-tanstack-query";
import { useStepUp, type WithStepUp } from "../../../components/step-up/step-up-provider";

// The token is a credential: it is shown on request, after the user confirms their identity
const revealTokenAtom = atomWithMutation(() => ({
  mutationKey: ["access-token"],
  mutationFn: async (withStepUp: WithStepUp) => {
    const result = await withStepUp(t("account.token.showStepUp"), () => sameOriginFetch("/api/current-user/token"));
    return result.ok ? result.json() : {};
  },
}));

const resetTokenAtom = atomWithMutation(() => ({
  mutationKey: ["reset-token"],
  mutationFn: async (withStepUp: WithStepUp) => {
    const result = await withStepUp(t("account.token.resetStepUp"), () =>
      sameOriginFetch("/api/current-user/reset-token/", {
        method: "post",
      }),
    );
    return result.ok ? result.json() : {};
  },
}));

const currentTokenAtom = atom((get) => {
  const revealedToken = get(revealTokenAtom).data?.token;
  const resetToken = get(resetTokenAtom).data?.token;

  return resetToken ?? revealedToken;
});

const curlStringAtom = atom((get) => {
  const currentToken = get(currentTokenAtom) ?? "<your access token>";
  const curlString = `curl -X GET ${location.origin}/api/projects/ -H 'Authorization: Token ${currentToken}'`;
  return curlString;
});

export const PersonalAccessToken = () => {
  const t = useT();
  const token = useAtomValue(currentTokenAtom);
  const withStepUp = useStepUp();
  const reveal = useAtomValue(revealTokenAtom);
  const reset = useAtomValue(resetTokenAtom);
  const curl = useAtomValue(curlStringAtom);
  const [copyToken, tokenCopied] = useCopyText({ defaultText: token });
  const [copyCurl, curlCopied] = useCopyText({ defaultText: curl });

  return (
    <div id="personal-access-token">
      <div className="flex flex-col gap-wide">
        <div className="flex w-full items-end justify-between gap-tight">
          <div className="min-w-0 flex-1">
            <Input name="token" label={t("account.token.accessToken")} readOnly value={token ?? "••••••••••••••••"} />
          </div>
          {!token && (
            <Button
              variant="primary"
              look="outlined"
              onClick={() => reveal.mutate(withStepUp)}
              waiting={reveal.isPending}
              data-testid="access-token-show"
            >
              {t("account.token.show")}
            </Button>
          )}
          <Button
            leading={<CopyIcon />}
            onClick={() => copyToken()}
            disabled={!token || tokenCopied}
            variant="primary"
            look="outlined"
            className="w-[116px]"
          >
            {tokenCopied ? t("common.copied") : t("common.copy")}
          </Button>
          <Button variant="negative" look="outlined" onClick={() => reset.mutate(withStepUp)}>
            {t("account.token.reset")}
          </Button>
        </div>
        <Field id="example-curl" label={t("account.token.exampleCurl")} wired>
          <div className="flex w-full items-start justify-between gap-tight">
            <div className="min-w-0 flex-1">
              <TextArea
                id="example-curl"
                name="example-curl"
                rows={3}
                resize="none"
                readOnly
                value={curl ?? ""}
                data-testid="example-curl-textarea"
              />
            </div>
            <Button
              leading={<CopyIcon />}
              onClick={() => copyCurl()}
              disabled={curlCopied}
              variant="primary"
              look="outlined"
              className="w-[116px]"
              data-testid="example-curl-copy"
            >
              {curlCopied ? t("common.copied") : t("common.copy")}
            </Button>
          </div>
        </Field>
      </div>
    </div>
  );
};

export function PersonalAccessTokenDescription() {
  const t = useT();

  return (
    <Typography>
      {t("account.token.description")}
      {!window.APP_SETTINGS?.whitelabel_is_active && (
        <>
          {" "}
          {t("account.token.docsPrefix")}{" "}
          <a
            href="https://labelstud.io/guide/api.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex gap-tighter"
          >
            {t("account.token.docsLink")} <ArrowSquareOutIcon size={20} />
          </a>
        </>
      )}
    </Typography>
  );
}
