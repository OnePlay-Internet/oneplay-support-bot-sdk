import { W as Workflow, b as WorkflowNode, c as WorkflowOption, A as ActionHandler, V as Validator, L as Labels, d as ApiEnvironment } from './widget-Bu8-qaas.cjs';
export { e as ActionContext, f as ActionResult, g as ActionResultObject, h as ApiOptions, B as BotMessage, i as BotState, j as BotStatus, C as ControllerOptions, E as EVENT_NAMES, k as EventHandler, l as EventHandlers, m as EventMap, n as EventName, I as InputType, o as SubmitResult, p as SupportBotController, a as SupportBotInstance, S as SupportBotOptions, T as Theme, q as TicketPayload, r as TicketResponse, U as UserProfile, s as ValidatorContext, t as WorkflowAction, u as WorkflowInput, v as createSupportBot, w as defaultWorkflow } from './widget-Bu8-qaas.cjs';

declare class WorkflowValidationError extends Error {
    readonly issues: string[];
    constructor(issues: string[]);
}
interface KnownNames {
    /** Registered action types. When given, unknown `action.type` values are reported. */
    actions?: readonly string[];
    /** Registered validator names. When given, unknown `input.validation` values are reported. */
    validators?: readonly string[];
}
/** Collects every problem in a workflow definition. Returns an empty array when it is valid. */
declare function findWorkflowIssues(workflow: unknown, known?: KnownNames): string[];
/** Throws a `WorkflowValidationError` listing every problem found. */
declare function validateWorkflow(workflow: unknown, known?: KnownNames): asserts workflow is Workflow;
/** Identity helper that type-checks and validates a workflow at definition time. */
declare function defineWorkflow<T extends Workflow>(workflow: T): T;

type Data = Record<string, unknown>;
interface HistoryEntry {
    nodeId: string;
    /** Collected data as it was before leaving `nodeId`, restored on back. */
    data: Data;
}
interface EngineState {
    nodeId: string;
    history: HistoryEntry[];
    collectedData: Data;
}
interface EngineSnapshot {
    nodeId: string;
    node: WorkflowNode;
    canGoBack: boolean;
    collectedData: Data;
}
type WorkflowEngine = ReturnType<typeof createWorkflowEngine>;
/** Pure state machine over an already validated workflow. No I/O, no DOM. */
declare function createWorkflowEngine(workflow: Workflow): {
    snapshot: () => EngineSnapshot;
    chooseOption(optionId: string): WorkflowOption;
    submitInput(value: string): void;
    /** Jump without recording history, so Back skips over the node being left. */
    goTo(nodeId: string): void;
    goBack(): boolean;
    restart(): void;
    setData(data: Data): void;
    serialize(): EngineState;
    /** Returns false (and leaves the engine untouched) when the state does not fit this workflow. */
    restore(state: Partial<EngineState> | null | undefined): boolean;
};

declare const ACTION_TYPES: {
    readonly SHOW_ANSWER: "show_answer";
    readonly CREATE_TICKET: "create_ticket";
};
declare const builtinActions: Record<string, ActionHandler>;

declare const builtinValidators: Record<string, Validator>;

declare const defaultLabels: Labels;

/** Support backend base URL per environment. */
declare const API_BASE_URLS: Readonly<Record<ApiEnvironment, string>>;
declare const DEFAULT_ENVIRONMENT: ApiEnvironment;
declare class SupportBotApiError extends Error {
    readonly status: number;
    /** Error code from the backend, e.g. `unknown_key`, `revoked_key`, `origin_not_allowed`. */
    readonly code?: string;
    constructor(message: string, status: number, code?: string);
}

/** Replaces `{{path.to.value}}` placeholders. Unknown paths render as an empty string. */
declare function formatTemplate(template: string, scope: Record<string, unknown>): string;

/** Package version. Reads "dev" when the source is used directly instead of the build. */
declare const VERSION: string;

export { ACTION_TYPES, API_BASE_URLS, ActionHandler, ApiEnvironment, DEFAULT_ENVIRONMENT, type EngineState, Labels, SupportBotApiError, VERSION, Validator, Workflow, type WorkflowEngine, WorkflowNode, WorkflowOption, WorkflowValidationError, builtinActions, builtinValidators, createWorkflowEngine, defaultLabels, defineWorkflow, findWorkflowIssues, formatTemplate, validateWorkflow };
