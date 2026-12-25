import { t } from "@humansignal/core";
import { htmlEscape, sanitizeHtml } from "./html";

const URL_CORS_DOCS = "https://labelstud.io/guide/storage.html#Troubleshoot-CORS-and-access-problems";
const URL_TAGS_DOCS = "https://labelstud.io/tags";

export default {
  get DONE() {
    return t("editor.actions.done");
  },
  get NO_COMP_LEFT() {
    return t("editor.actions.noCompLeft");
  },
  get NO_NEXT_TASK() {
    return t("editor.actions.noNextTask");
  },
  get NO_ACCESS() {
    return t("editor.actions.noAccess");
  },

  get CONFIRM_TO_DELETE_ALL_REGIONS() {
    return t("editor.actions.confirmDeleteAllRegions");
  },

  // Tree validation messages
  ERR_REQUIRED: ({ modelName, field }) => {
    return t("editor.errors.required", {
      field: htmlEscape(field),
      modelName: htmlEscape(modelName),
    });
  },

  ERR_UNKNOWN_TAG: ({ modelName, field, value }) => {
    return t("editor.errors.unknownTag", {
      modelName: htmlEscape(modelName),
      field: htmlEscape(field),
      value: htmlEscape(value),
    });
  },

  ERR_TAG_NOT_FOUND: ({ modelName, field, value }) => {
    return t("editor.errors.tagNotFound", {
      modelName: htmlEscape(modelName),
      field: htmlEscape(field),
      value: htmlEscape(value),
    });
  },

  ERR_TAG_UNSUPPORTED: ({ modelName, field, value, validType }) => {
    return t("editor.errors.tagUnsupported", {
      modelName: htmlEscape(modelName),
      field: htmlEscape(field),
      value: htmlEscape(value),
      validType: htmlEscape([].concat(validType).join(", ")),
    });
  },

  ERR_PARENT_TAG_UNEXPECTED: ({ validType, value }) => {
    return t("editor.errors.parentTagUnexpected", {
      value: htmlEscape(value),
      validType: htmlEscape([].concat(validType).join(", ")),
    });
  },

  ERR_BAD_TYPE: ({ modelName, field, validType }) => {
    return t("editor.errors.badType", {
      modelName: htmlEscape(modelName),
      field: htmlEscape(field),
      validType: htmlEscape(validType),
    });
  },

  ERR_INTERNAL: ({ value }) => {
    return t("editor.errors.internal", { value: htmlEscape(value) });
  },

  ERR_GENERAL: ({ value }) => {
    return value;
  },

  // Object loading errors
  URL_CORS_DOCS,
  URL_TAGS_DOCS,

  ERR_LOADING_AUDIO({ attr, url, error }) {
    return (
      <div data-testid="error:audio">
        <p
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(t("editor.errors.loadingAudio", { attr: htmlEscape(attr) })),
          }}
        />
        <p>{t("editor.errors.loadingAudioTechnical", { error })}</p>
        <p>{t("editor.errors.urlLabel", { url: htmlEscape(url) })}</p>
      </div>
    );
  },

  ERR_LOADING_S3({ attr, url }) {
    return `
    <div>
      <p>${t("editor.errors.loadingS3", { attr: htmlEscape(attr) })}</p>
      <p>${t("editor.errors.urlValue", { href: encodeURI(url), url: htmlEscape(url) })}</p>
    </div>`;
  },

  ERR_LOADING_CORS({ attr, url }) {
    return `
    <div>
      <p>
        ${t("editor.errors.loadingCors", { attr: htmlEscape(attr), docsUrl: URL_CORS_DOCS })}
      </p>
      <p>
        ${t("editor.errors.loadingAlsoCheck")}
        <ul>
          <li>${t("editor.errors.urlIsValid")}</li>
          <li>${t("editor.errors.networkReachable")}</li>
        </ul>
      </p>
      <p>${t("editor.errors.urlValue", { href: encodeURI(url), url: htmlEscape(url) })}</p>
    </div>`;
  },

  ERR_LOADING_HTTP({ attr, url, error }) {
    return `
    <div data-testid="error:http">
      <p>${t("editor.errors.loadingHttp", { attr: htmlEscape(attr) })}</p>
      <p>
        ${t("editor.errors.thingsToLookOutFor")}
        <ul>
          <li>${t("editor.errors.urlIsValid")}</li>
          <li>${t("editor.errors.urlSchemeMatches")}</li>
          <li>${t("editor.errors.staticServerCors", { docsUrl: URL_CORS_DOCS })}</li>
        </ul>
      </p>
      <p>
        ${t("editor.errors.technicalDescription", { error: htmlEscape(error) })}
        <br />
        ${t("editor.errors.urlValue", { href: encodeURI(url), url: htmlEscape(url) })}
      </p>
    </div>`;
  },
};
