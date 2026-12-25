import { useCallback, useState } from "react";
import { useT } from "@humansignal/core";
import { Button } from "@humansignal/ui";
import { useAPI } from "../../../providers/ApiProvider";
import { Typography } from "@humansignal/ui";

export const StartModelTraining = ({ backend }) => {
  const t = useT();
  const api = useAPI();
  const [response, setResponse] = useState(null);

  const onStartTraining = useCallback(
    async (backend) => {
      const res = await api.callApi("trainMLBackend", {
        params: {
          pk: backend.id,
        },
      });

      setResponse(res.response || {});
    },
    [api],
  );

  return (
    <div className="max-w-[680px]">
      <Typography size="small" className="text-neutral-content-subtler">
        {t("settings.model.startTraining.desc")}
      </Typography>
      <Typography size="small" className="text-neutral-content-subtler mt-base mb-wide">
        {t("settings.model.startTraining.note")}
      </Typography>

      {!response && (
        <Button
          onClick={() => {
            onStartTraining(backend);
          }}
        >
          {t("settings.model.startTraining.button")}
        </Button>
      )}

      {!!response && (
        <>
          <pre>{t("settings.model.startTraining.sent")}</pre>
          <pre>{t("settings.model.startTraining.response", { response: JSON.stringify(response, null, 2) })}</pre>
        </>
      )}
    </div>
  );
};
