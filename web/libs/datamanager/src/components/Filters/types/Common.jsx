import { FilterDropdown } from "../FilterDropdown";
import { t } from "@humansignal/core";

export const Common = [
  {
    key: "empty",
    label: "is empty",
    input: (props) => (
      <FilterDropdown
        value={props.value ?? false}
        onChange={(value) => props.onChange(value)}
        items={[
          { value: true, label: t("datamanager.operator.yes") },
          { value: false, label: t("datamanager.operator.no") },
        ]}
        disabled={props.disabled}
        readOnly={props.readOnly}
      />
    ),
  },
];
