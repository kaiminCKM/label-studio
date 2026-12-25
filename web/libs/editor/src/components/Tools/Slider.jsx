import { Fragment } from "react";
import { Slider } from "antd";
import { Button, cn, Tooltip } from "@humansignal/ui";
import { observer } from "mobx-react";

import styles from "./Styles.module.css";

const SliderTool = observer((props) => {
  return (
    <Fragment>
      <Slider
        value={props.value}
        defaultValue={props.default || 15}
        max={props.max || 50}
        min={1}
        vertical
        tipFormatter={null}
        style={{ height: props.height || 100 }}
        onChange={props.onChange}
      />
      <Tooltip title={props.title} alignment="top-left">
        <Button
          look={props.selected ? "filled" : "outlined"}
          className={cn(styles.button, "rounded-full")}
          onClick={props.onClick}
        >
          {props.icon}
        </Button>
      </Tooltip>
    </Fragment>
  );
});

export default SliderTool;
