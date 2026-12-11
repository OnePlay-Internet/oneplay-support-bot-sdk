export { createSupportBot, type SupportBotInstance } from "./ui/widget";
export { SupportBotController, defaultWorkflow, type SubmitResult } from "./controller";
export { defineWorkflow, validateWorkflow, findWorkflowIssues, WorkflowValidationError } from "./workflow/validate";
export { createWorkflowEngine, type WorkflowEngine, type EngineState } from "./workflow/engine";
export { ACTION_TYPES, builtinActions } from "./actions";
export { builtinValidators } from "./validators";
export { defaultLabels } from "./labels";
export { SupportBotApiError, API_BASE_URLS, DEFAULT_ENVIRONMENT } from "./api";
export { formatTemplate } from "./template";
export { EVENT_NAMES } from "./types";
export type * from "./types";

declare const __SDK_VERSION__: string;

/** Package version. Reads "dev" when the source is used directly instead of the build. */
export const VERSION: string = typeof __SDK_VERSION__ === "string" ? __SDK_VERSION__ : "dev";
