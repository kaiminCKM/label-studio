import { z } from "zod";
import { type t, useT } from "@humansignal/core";
import { Button, ModalWindow } from "@humansignal/ui";
import {
  Form,
  FormInput,
  FormMessage,
  FormSelect,
  FormTextArea,
  FormToggle,
  requiredText,
  secret,
  useAppForm,
  useFormValue,
} from "@humansignal/app-common/forms";

const getSchema = (translate: typeof t) =>
  z.object({
    title: requiredText(translate("settings.model.form.enterName")),
    url: requiredText(translate("settings.model.form.enterBackendUrl")),
    auth_method: z.enum(["NONE", "BASIC_AUTH"]),
    basic_auth_user: z.string().nullish(),
    basic_auth_pass: secret(),
    extra_params: z.string().nullish(),
    is_interactive: z.boolean(),
  });

type Backend = Partial<Omit<z.input<typeof schema>, "extra_params">> & {
  id: number;
  basic_auth_pass_is_set?: boolean;
  extra_params?: unknown;
};

// Extra params stored as a JSON object (through the API or the SDK) are edited as JSON text and sent back as an object.
const extraParamsText = (value: unknown) =>
  typeof value === "string" ? value : value == null ? "" : JSON.stringify(value, null, 2);

const extraParamsValue = (text: string | null | undefined, stored: unknown) => {
  if (!text || stored == null || typeof stored === "string") return text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

type CustomBackendDialogProps = {
  open: boolean;
  action: "addMLBackend" | "updateMLBackend";
  backend?: Backend | null;
  project: { id: number };
  onSubmit: (response: unknown) => void;
  onClose: () => void;
};

const CUSTOM_BACKEND_FORM_ID = "ml-backend-form";

/** Connect Model and Edit Model: the backend form in a dialog, with Cancel and Validate and Save in its footer. */
const CustomBackendDialog = ({ open, action, backend, project, onSubmit, onClose }: CustomBackendDialogProps) => {
  const t = useT();
  const form = useAppForm({
    schema: getSchema(t),
    defaultValues: {
      title: backend?.title ?? "",
      url: backend?.url ?? "",
      auth_method: backend?.auth_method ?? "NONE",
      basic_auth_user: backend?.basic_auth_user ?? "",
      basic_auth_pass: "",
      extra_params: extraParamsText(backend?.extra_params),
      is_interactive: backend?.is_interactive ?? false,
    },
    action,
    params: { pk: backend?.id },
    // The credentials belong to basic authentication: with another method they are not part of the request.
    // The API wants the password key with that method, and keeps the stored password when it comes empty.
    prepareData: ({ basic_auth_user, basic_auth_pass, ...data }) => ({
      ...data,
      extra_params: extraParamsValue(data.extra_params, backend?.extra_params),
      ...(data.auth_method === "BASIC_AUTH" ? { basic_auth_user, basic_auth_pass: basic_auth_pass ?? "" } : {}),
      project: project.id,
    }),
    // The API answers 200 with `error_message` when it saved nothing because the backend did not validate.
    failureMessage: (response) => {
      const error = (response as { error_message?: string } | null)?.error_message;
      return error
        ? t(backend ? "settings.model.form.failureSave" : "settings.model.form.failureAdd", { error })
        : null;
    },
    savedMessage: t("settings.common.savedMessage"),
    onSuccess: onSubmit,
  });
  const authMethod = useFormValue(form, "auth_method");

  return (
    <ModalWindow
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t(backend ? "settings.model.form.editTitle" : "settings.model.form.connectTitle")}
      size="medium"
      closeOnScrimClick={false}
      dataTestId="ml-settings-modal"
      footer={
        <div className="flex justify-end gap-tight">
          <Button type="button" variant="neutral" look="outlined" onClick={onClose}>
            {t("settings.model.form.cancel")}
          </Button>
          {/* Validating the connection again with nothing changed is a real use, as before: never disabled. */}
          <Button type="submit" form={CUSTOM_BACKEND_FORM_ID} waiting={form.isSubmitting}>
            {t("settings.model.form.validateAndSave")}
          </Button>
        </div>
      }
    >
      <Form form={form} id={CUSTOM_BACKEND_FORM_ID}>
        <FormInput
          form={form}
          name="title"
          label={t("settings.model.form.name")}
          placeholder={t("settings.model.form.enterName")}
          required
        />
        <FormInput form={form} name="url" label={t("settings.model.form.backendUrl")} required />

        <div className="grid grid-cols-2 gap-base">
          <FormSelect
            form={form}
            name="auth_method"
            label={t("settings.model.form.authMethod")}
            options={[
              { label: t("settings.model.form.authNone"), value: "NONE" },
              { label: t("settings.model.form.authBasic"), value: "BASIC_AUTH" },
            ]}
          />
        </div>

        {authMethod === "BASIC_AUTH" && (
          <div className="grid grid-cols-2 gap-base">
            <FormInput form={form} name="basic_auth_user" label={t("settings.model.form.basicUser")} />
            <FormInput
              form={form}
              name="basic_auth_pass"
              label={t("settings.model.form.basicPass")}
              type="password"
              storedSecret={Boolean(backend?.basic_auth_pass_is_set)}
            />
          </div>
        )}

        <FormTextArea form={form} name="extra_params" label={t("settings.model.form.extraParams")} rows={5} />

        <FormToggle
          form={form}
          name="is_interactive"
          label={t("settings.model.form.interactive")}
          description={t("settings.model.form.interactiveDesc")}
        />

        <FormMessage />
      </Form>
    </ModalWindow>
  );
};

export { CustomBackendDialog };
