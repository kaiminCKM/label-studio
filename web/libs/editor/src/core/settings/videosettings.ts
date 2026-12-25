import type { SettingsProperties } from "./types";

export default {
  videoDrawOutside: {
    description: "editor.panels.videoDrawOutside",
    defaultValue: false,
    type: "boolean",
  },
  videoHopSize: {
    description: "editor.panels.videoHopSize",
    defaultValue: 10,
    type: "number",
  },
} as SettingsProperties;
