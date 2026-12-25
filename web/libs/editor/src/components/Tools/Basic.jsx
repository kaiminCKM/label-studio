import { Button, Tooltip } from "@humansignal/ui";
import { useT } from "@humansignal/core";
import { observer } from "mobx-react";

import styles from "./Styles.module.css";

const BasicToolView = observer((props) => {
  const t = useT();

  return (
    <Tooltip title={props.tooltip} alignment="top-left">
      <Button
        shape="circle"
        variant={props.selected ? "primary" : "neutral"}
        disabled={!!props.disabled}
        leading={props.icon}
        className={styles.button}
        onClick={props.onClick}
        aria-label={props.tooltip || t("editor.actions.toolButton")}
      />
    </Tooltip>
  );
});

export default BasicToolView;
