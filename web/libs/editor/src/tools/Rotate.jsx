import { observer } from "mobx-react";
import { types } from "mobx-state-tree";

import { useT } from "@humansignal/core";
import BaseTool from "./Base";
import ToolMixin from "../mixins/Tool";
import { Tool } from "../components/Toolbar/Tool";
import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon } from "@humansignal/icons";

const ToolView = observer(({ item }) => {
  const t = useT();

  return (
    <>
      <Tool
        active={item.selected}
        icon={<ArrowCounterClockwiseIcon />}
        ariaLabel="rotate-left"
        label={t("editor.toolbar.toolRotateLeft")}
        shortcut="tool:rotate-left"
        onClick={() => {
          item.rotate(-90);
        }}
      />
      <Tool
        active={item.selected}
        icon={<ArrowClockwiseIcon />}
        ariaLabel="rotate-right"
        label={t("editor.toolbar.toolRotateRight")}
        shortcut="tool:rotate-right"
        onClick={() => {
          item.rotate(90);
        }}
      />
    </>
  );
});

const _Tool = types
  .model("RotateTool", {
    group: "control",
  })
  .views((self) => ({
    get viewClass() {
      return () => <ToolView item={self} />;
    },
  }))
  .actions((self) => ({
    rotate(degree) {
      self.obj.rotate(degree);
    },
  }));

const Rotate = types.compose(_Tool.name, ToolMixin, BaseTool, _Tool);

export { Rotate };
