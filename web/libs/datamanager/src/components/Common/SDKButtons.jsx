import { useSDK } from "../../providers/SDKProvider";
import { Button } from "@humansignal/ui";
import { useT } from "@humansignal/core";

const ARIA_LABEL_KEYS = {
  settingsClicked: "datamanager.sdk.settingsButton",
  importClicked: "datamanager.sdk.importButton",
  exportClicked: "datamanager.sdk.exportButton",
};

const SDKButton = ({ eventName, testId, ...props }) => {
  const t = useT();
  const sdk = useSDK();

  return sdk.hasHandler(eventName) ? (
    <Button
      {...props}
      size={props.size ?? "small"}
      look={props.look ?? "outlined"}
      variant={props.variant ?? "neutral"}
      aria-label={ARIA_LABEL_KEYS[eventName] ? t(ARIA_LABEL_KEYS[eventName]) : eventName}
      data-testid={testId}
      onClick={() => {
        sdk.invoke(eventName);
      }}
    />
  ) : null;
};

export const SettingsButton = ({ ...props }) => {
  return <SDKButton {...props} eventName="settingsClicked" />;
};

export const ImportButton = ({ ...props }) => {
  return <SDKButton {...props} eventName="importClicked" testId="dm-import-button" />;
};

export const ExportButton = ({ ...props }) => {
  return <SDKButton {...props} eventName="exportClicked" testId="dm-export-button" />;
};
