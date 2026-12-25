import { Fragment } from "react";
import { Dropdown, Menu, Slider } from "antd";
import { Button } from "@humansignal/ui";
import { IconRefresh } from "@humansignal/icons";
import { observer } from "mobx-react";
import { useT } from "@humansignal/core";

import styles from "./Styles.module.css";

const SliderDropDownTool = observer((props) => {
  const t = useT();
  const menu = (
    <Menu>
      <Menu.Item key="1">
        <Slider
          defaultValue={props.default || 15}
          max={props.max || 50}
          value={props.value}
          min={0}
          vertical
          tipFormatter={null}
          style={{ height: props.height || 100 }}
          onChange={props.onChange}
        />
        <Button variant={props.selected ? "primary" : "neutral"} className={styles.button} onClick={props.onResetClick}>
          <IconRefresh />
        </Button>
      </Menu.Item>
    </Menu>
  );

  return (
    <Fragment>
      <Dropdown overlay={menu}>
        <Button className={styles.button} aria-label={t("editor.actions.sliderOptions")}>
          {props.icon}
        </Button>
      </Dropdown>
    </Fragment>
  );
});

export default SliderDropDownTool;
