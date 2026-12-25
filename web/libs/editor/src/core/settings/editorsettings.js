// Visible labels are i18n keys resolved by consumers at render time, so switching language
// updates the settings modal without reloading this module.
export default {
  enableHotkeys: {
    newUI: {
      title: "editor.toolbar.labelingHotkeys",
      description: "editor.toolbar.labelingHotkeysDescription",
    },
    description: "editor.toolbar.enableLabelingHotkeys",
    onChangeEvent: "toggleHotkeys",
    defaultValue: true,
  },
  enableTooltips: {
    newUI: {
      title: "editor.toolbar.showHotkeysOnTooltips",
      description: "editor.toolbar.showHotkeysOnTooltipsDescription",
    },
    description: "editor.toolbar.showHotkeyTooltips",
    onChangeEvent: "toggleTooltips",
    checked: "",
    defaultValue: false,
  },
  enableLabelTooltips: {
    newUI: {
      title: "editor.toolbar.showHotkeysOnLabels",
      description: "editor.toolbar.showHotkeysOnLabelsDescription",
    },
    description: "editor.toolbar.showLabelsHotkeyTooltips",
    onChangeEvent: "toggleLabelTooltips",
    defaultValue: true,
  },
  showLabels: {
    newUI: {
      title: "editor.toolbar.showRegionLabels",
      description: "editor.toolbar.showRegionLabelsDescription",
    },
    description: "editor.toolbar.showLabelsInsideRegions",
    onChangeEvent: "toggleShowLabels",
    defaultValue: false,
  },
  continuousLabeling: {
    newUI: {
      title: "editor.toolbar.keepLabelSelected",
      description: "editor.toolbar.keepLabelSelectedDescription",
    },
    description: "editor.toolbar.keepLabelSelected",
    onChangeEvent: "toggleContinuousLabeling",
    defaultValue: false,
  },
  selectAfterCreate: {
    newUI: {
      title: "editor.toolbar.selectRegionAfterCreate",
      description: "editor.toolbar.selectRegionAfterCreateDescription",
    },
    description: "editor.toolbar.selectRegionsAfterCreate",
    onChangeEvent: "toggleSelectAfterCreate",
    defaultValue: false,
  },
  showLineNumbers: {
    newUI: {
      tags: "Text Tag",
      title: "editor.toolbar.showLineNumbers",
      description: "editor.toolbar.showLineNumbersDescription",
    },
    description: "editor.toolbar.showLineNumbersForText",
    onChangeEvent: "toggleShowLineNumbers",
    defaultValue: false,
  },
  preserveSelectedTool: {
    newUI: {
      tags: "Image Tag",
      title: "editor.toolbar.keepSelectedTool",
      description: "editor.toolbar.keepSelectedToolDescription",
    },
    description: "editor.toolbar.rememberSelectedTool",
    onChangeEvent: "togglepreserveSelectedTool",
    defaultValue: true,
  },
  enableSmoothing: {
    newUI: {
      tags: "Image Tag",
      title: "editor.toolbar.pixelSmoothingOnZoom",
      description: "editor.toolbar.pixelSmoothingOnZoomDescription",
    },
    description: "editor.toolbar.enableImageSmoothing",
    onChangeEvent: "toggleSmoothing",
    defaultValue: true,
  },
  invertedZoom: {
    newUI: {
      tags: "Image Tag",
      title: "editor.toolbar.invertZoomDirection",
      description: "editor.toolbar.invertZoomDirectionDescription",
    },
    description: "editor.toolbar.enableInvertedZoomDirection",
    onChangeEvent: "toggleInvertedZoom",
    defaultValue: false,
  },
};
