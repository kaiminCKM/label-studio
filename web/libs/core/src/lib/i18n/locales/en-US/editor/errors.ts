import type { MessageKey } from "../../zh-CN";

export const errors = {
  "editor.errors.required": "Attribute <b>{{field}}</b> is required for <b>{{modelName}}</b>",
  "editor.errors.unknownTag":
    "Tag with name <b>{{value}}</b> is not registered. Referenced by <b>{{modelName}}#{{field}}</b>.",
  "editor.errors.tagNotFound":
    "Tag with name <b>{{value}}</b> does not exist in the config. Referenced by <b>{{modelName}}#{{field}}</b>.",
  "editor.errors.tagUnsupported":
    "Invalid attribute <b>{{field}}</b> for <b>{{modelName}}</b>: referenced tag is <b>{{value}}</b>, but <b>{{modelName}}</b> can only control <b>{{validType}}</b>",
  "editor.errors.parentTagUnexpected": "Tag <b>{{value}}</b> must be a child of one of the tags <b>{{validType}}</b>.",
  "editor.errors.badType":
    "Attribute <b>{{field}}</b> of tag <b>{{modelName}}</b> has invalid type. Valid types are: <b>{{validType}}</b>.",
  "editor.errors.internal":
    "Internal error. See browser console for more info. Try again or contact developers.<br/>{{value}}",
  "editor.errors.loadingAudio": "Error while loading audio. Check <code>{{attr}}</code> field in task.",
  "editor.errors.loadingAudioTechnical": "Technical description: {{error}}",
  "editor.errors.urlLabel": "URL: {{url}}",
  "editor.errors.loadingS3":
    "There was an issue loading URL from <code>{{attr}}</code> value. The request parameters are invalid. If you are using S3, make sure you’ve specified the right bucket region name.",
  "editor.errors.loadingCors":
    'There was an issue loading URL from <code>{{attr}}</code> value. Most likely that\'s because static server has wide-open CORS. <a href="{{docsUrl}}" target="_blank">Read more on that here.</a>',
  "editor.errors.loadingAlsoCheck": "Also check that:",
  "editor.errors.urlIsValid": "URL is valid",
  "editor.errors.networkReachable": "Network is reachable",
  "editor.errors.loadingHttp": "There was an issue loading URL from <code>{{attr}}</code> value",
  "editor.errors.thingsToLookOutFor": "Things to look out for:",
  "editor.errors.urlSchemeMatches": "URL scheme matches the service scheme, i.e. https and https",
  "editor.errors.staticServerCors":
    'The static server has wide-open CORS, <a href={{docsUrl}} target="_blank">more on that here</a>',
  "editor.errors.technicalDescription": "Technical description: <code>{{error}}</code>",
  "editor.errors.urlValue": 'URL: <code><a href="{{href}}" target="_blank" rel="noreferrer">{{url}}</a></code>',
  "editor.errors.minDate": "min date is {{min}}",
  "editor.errors.maxDate": "max date is {{max}}",
  "editor.errors.invalidDate": 'Date "{{date}}" is not valid: {{errors}}.',
  "editor.errors.dateTimeRequired": 'DateTime "{{name}}" is required.',
  "editor.errors.checkboxRequired": 'Checkbox "{{name}}" is required.',
  "editor.errors.taxonomyMaxSelected":
    "The number of options selected ({{count}}) exceed the maximum allowed ({{max}}). To proceed, first unselect excess options for:\r\n • Taxonomy ({{name}})",
  "editor.errors.choicesMaxSelected":
    "The number of options selected ({{count}}) exceed the maximum allowed (1). To proceed, first unselect excess options for:\r\n • Choices ({{name}})",
  "editor.errors.maxUsagesExceeded": "You can't use {{value}} more than {{max}} time(s)",
  "editor.errors.numberMin": "Value must be greater than or equal to {{min}}",
  "editor.errors.numberMax": "Value must be less than or equal to {{max}}",
  "editor.errors.numberStep": "The two nearest valid values are {{lower}} and {{upper}}",
  "editor.errors.invalidNumber": 'Number "{{value}}" is not valid: {{errors}}.',
  "editor.errors.numberRequired": 'Number "{{name}}" is required.',
  "editor.errors.ratingRequired": 'Rating "{{name}}" is required.',
  "editor.errors.taxonomyRequired": 'Taxonomy "{{name}}" is required.',
  "editor.errors.taxonomyAllowAddLabelsWithApi":
    "Invalid Taxonomy config: `allowAddLabels` cannot be used with `apiUrl`. Add/remove labels is disabled for external taxonomies.",
  "editor.errors.textareaRequired": 'Input for the textarea "{{name}}" is required.',
  "editor.errors.textareaDuplicate": "There is already an entry with that text. Please enter unique text.",
  "editor.errors.pairwiseInvalidToName":
    "Incorrect toName parameter on Pairwise, must be two names separated by a comma: name1,name2",
  "editor.errors.invalidUrl": "URL ({{url}}) is not valid.",
  "editor.errors.paragraphsUrlDataDirect":
    'You should not put data directly into your task if you use valuetype="url".',
  "editor.errors.paragraphsUrlEmpty": "URL is empty, check {{value}} in data JSON.",
  "editor.errors.paragraphsSecureMode": 'In SECURE MODE valuetype set to "url" by default.',
  "editor.errors.richtextDataTypeMismatch": "Do not put text directly in task data if you use valueType=url.",
  "editor.errors.richtextSecureMode": 'In SECURE MODE valueType is set to "url" by default.',
  "editor.errors.richtextLoadingError": "Loading URL ({{url}}) unsuccessful: {{error}}",
  "editor.errors.paragraphsNotArray": "Provided data is not an array",
  "editor.errors.paragraphsNameKeyNotFound":
    '"{{key}}" field not found in task data; check your <b>nameKey</b> parameter',
  "editor.errors.paragraphsTextKeyNotFound":
    '"{{key}}" field not found in task data; check your <b>textKey</b> parameter',
  "editor.errors.paragraphsWrongFormat":
    'Task data (provided as <b>{{value}}</b>) has wrong format.<br/>It should be an array of objects with fields, defined by <b>nameKey</b> ("author" by default) and <b>textKey</b> ("text" by default)',
  "editor.errors.timeseriesTimeColumnNonNumbers":
    "Looks like your <b>timeColumn</b> ({{column}}) contains non-numbers.",
  "editor.errors.timeseriesTimeFormatRequired":
    "You have to use <b>timeFormat</b> parameter if your values are datetimes.",
  "editor.errors.timeseriesFirstWrongValues": "First wrong values: {{values}}",
  "editor.errors.timeseriesReadDocsLink": '<a href="{{docsUrl}}" target="_blank">Read Documentation</a> for details.',
  "editor.errors.timeseriesTimeColumnNonSequential":
    "<b>timeColumn</b> ({{column}}) must be incremental and sequentially ordered.",
  "editor.errors.timeseriesTimeColumnUnparsable": "<b>timeColumn</b> ({{column}}) cannot be parsed.",
  "editor.errors.timeseriesTimeFormatMismatch":
    "Your <b>timeFormat</b>: {{format}}. It should be compatible with these values.",
  "editor.errors.timeseriesMicrosecondsNotSupported":
    "<b>Note:</b> %f (microseconds) is not supported by D3. Use %L (milliseconds) instead and convert your data to 3-digit milliseconds.",
  "editor.errors.timeseriesValueRequired":
    'Attribute <b>value</b> for <b>{{name}}</b> should be provided when <b>valuetype="url"</b>',
  "editor.errors.timeseriesUrlNotFound": "Cannot find url in <b>{{field}}</b> field of your task",
  "editor.errors.timeseriesCsvParseError": "Problems with parsing CSV: {{error}}<br>URL: {{url}}",
  "editor.errors.timeseriesKeyColumnNotFound":
    '<b>{{column}}</b> not found in data. Use <b>valueType="url"</b> for data loading or column index for headless csv',
  "editor.errors.videoVectorFrameBlockedTooltip": "Close the open VideoVector or delete it to change frames",
  "editor.errors.attributeNameNotAllowed": "Attribute <b>name</b> is not allowed for tag <b>{{tagName}}</b>.",
  "editor.errors.perItemIncompatible":
    "Attribute <b>perItem</b> is incompatible with attribute <b>perRegion</b>. They define two different modes. However <b>perRegion</b> works fine even with multi-item mode of object tags.",
} satisfies Record<Extract<MessageKey, `editor.errors.${string}`>, string>;
