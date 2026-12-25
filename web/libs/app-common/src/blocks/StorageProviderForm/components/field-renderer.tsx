import { t } from "@humansignal/core";
import { Message } from "@humansignal/ui";
import { FormInput, FormNumberInput, FormSelect, FormTextArea, FormToggle } from "../../../forms";
import { resolveText, type FieldDefinition } from "../types/common";
import { isFieldRequired } from "../types/provider";
import { isDisabledByDependency, type StorageForm, type StorageValues } from "../values";

interface FieldRendererProps {
  form: StorageForm;
  field: FieldDefinition;
  /** The form's current values, for the rules that depend on other fields. */
  values: StorageValues;
  isEditMode?: boolean;
}

/** One field of a provider, bound to the wizard's form. A hidden field has no control: the form holds its value. */
export const FieldRenderer = ({ form, field, values, isEditMode = false }: FieldRendererProps) => {
  const required = isFieldRequired(field, isEditMode, values);
  const disabled = Boolean(field.readOnly) || isDisabledByDependency(field, values);
  const common = {
    form,
    name: field.name,
    label: resolveText(field.label),
    description: resolveText(field.description),
    required,
    disabled,
  };

  switch (field.type) {
    case "hidden":
      return null;
    case "text":
    case "password":
      return (
        <FormInput
          {...common}
          type={field.type}
          placeholder={resolveText(field.placeholder)}
          autoComplete={field.autoComplete}
          // The API never sends a secret back: a stored one shows as saved until the user chooses to replace it.
          storedSecret={isEditMode && Boolean(field.accessKey)}
        />
      );
    case "textarea":
      return (
        <FormTextArea {...common} placeholder={resolveText(field.placeholder)} autoComplete={field.autoComplete} />
      );
    case "number":
      return (
        <FormNumberInput
          {...common}
          min={field.min}
          max={field.max}
          step={field.step}
          placeholder={resolveText(field.placeholder)}
          stepper="none"
        />
      );
    case "counter":
      return <FormNumberInput {...common} min={field.min ?? 0} max={field.max} step={field.step ?? 1} />;
    case "select":
      return (
        <FormSelect
          {...common}
          options={(field.options ?? []).map((option) => ({ ...option, label: resolveText(option.label) ?? "" }))}
          placeholder={resolveText(field.placeholder)}
        />
      );
    case "toggle":
      return <FormToggle {...common} />;
    default:
      return (
        <Message variant="negative">
          {t("settings.storageForm.error.unknownFieldType", { type: String(field.type) })}
        </Message>
      );
  }
};
