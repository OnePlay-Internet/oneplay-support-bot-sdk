interface WorkflowOption {
    id: string;
    label: string;
    /** Node to move to when the option is picked. */
    next: string;
    /** Values merged into the collected data when the option is picked. */
    set?: Record<string, unknown>;
}
type InputType = "text" | "email" | "tel" | "number" | "textarea";
interface WorkflowInput {
    /** Key the answer is stored under in the collected data. */
    field: string;
    type?: InputType;
    placeholder?: string;
    /** Name (or names) of built-in or custom validators to run. */
    validation?: string | string[];
    /** Regular expression source the value must match. */
    pattern?: string;
    /** Error shown when `pattern` does not match. */
    patternMessage?: string;
    /** Allow submitting an empty value. */
    optional?: boolean;
    /** Pre-fill from `profile[field]` when available. Defaults to true. */
    prefill?: boolean;
    /** Node to move to after a valid answer. */
    next: string;
}
interface WorkflowAction {
    /** `show_answer`, `create_ticket`, or the name of a custom action. */
    type: string;
    [key: string]: unknown;
}
interface WorkflowNode {
    /** Bot message. Supports `{{field}}` and `{{profile.name}}` placeholders. */
    message: string;
    options?: WorkflowOption[];
    input?: WorkflowInput;
    /** Runs when the node is entered. */
    action?: WorkflowAction;
    /** Node to move to automatically once the action has finished. */
    next?: string;
}
interface Workflow {
    /** Used to namespace persisted conversations. */
    id?: string;
    startNode: string;
    nodes: Record<string, WorkflowNode>;
}
interface UserProfile {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
    [key: string]: unknown;
}
interface BotMessage {
    id: string;
    sender: "bot" | "user";
    text: string;
    kind: "text" | "error";
    nodeId?: string;
}
type BotStatus = "loading" | "ready" | "busy" | "error";
interface BotState {
    /**
     * `loading` – workflow is being fetched; `ready` – waiting for the user;
     * `busy` – an action is running; `error` – the last action failed.
     */
    status: BotStatus;
    nodeId: string | null;
    node: WorkflowNode | null;
    messages: readonly BotMessage[];
    collectedData: Readonly<Record<string, unknown>>;
    canGoBack: boolean;
    canRetry: boolean;
}
interface TicketPayload {
    template?: string;
    department?: string;
    departmentId?: string;
    priority?: string;
    workflowContext: {
        workflowId?: string;
        nodeId: string;
    };
    collectedData: Record<string, unknown>;
    profile?: UserProfile;
    metadata?: Record<string, unknown>;
    [key: string]: unknown;
}
interface TicketResponse {
    ticketId: string;
    [key: string]: unknown;
}
interface ActionContext {
    nodeId: string;
    node: WorkflowNode;
    workflow: Workflow;
    collectedData: Readonly<Record<string, unknown>>;
    profile: Readonly<UserProfile>;
    metadata: Readonly<Record<string, unknown>>;
    labels: Readonly<Labels>;
    /** Create a ticket through the configured API. Extra fields are merged into the payload. */
    createTicket(fields?: Record<string, unknown>): Promise<TicketResponse>;
    /** Post an extra bot message while the action is running. */
    say(text: string): void;
    /** Fill `{{placeholders}}` from collected data, profile and `extra`. */
    format(template: string, extra?: Record<string, unknown>): string;
}
interface ActionResultObject {
    /** Bot message to post. */
    text?: string;
    /** Node to jump to. Overrides the node's own `next`. */
    next?: string;
    /** Values merged into the collected data. */
    data?: Record<string, unknown>;
}
type ActionResult = void | string | ActionResultObject;
type ActionHandler = (action: WorkflowAction, context: ActionContext) => ActionResult | Promise<ActionResult>;
interface ValidatorContext {
    field: string;
    nodeId: string;
    collectedData: Readonly<Record<string, unknown>>;
    profile: Readonly<UserProfile>;
    labels: Readonly<Labels>;
}
type ValidatorResult = string | null | undefined | void;
/** Return an error message to reject the value, or nothing to accept it. */
type Validator = (value: string, context: ValidatorContext) => ValidatorResult | Promise<ValidatorResult>;
/** Support backend to talk to. Each one has its own API keys. */
type ApiEnvironment = "staging" | "prod";
interface ApiOptions {
    /** `staging` or `prod` (default). Picks the support backend URL; keys only work in their own environment. */
    environment?: ApiEnvironment;
    /**
     * API key issued to your app by the support team (`osb_…`). Sent as the `X-Api-Key` header.
     * It is visible to anyone who opens your page, so keys are restricted to your site's origins
     * and every use is logged; a leaked key can be deactivated at any time.
     */
    key?: string;
    /** Defaults to `/api/support/tickets`. */
    ticketPath?: string;
    /** Extra request headers, e.g. an auth token. May be async. */
    headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
    /** Defaults to `include` so cookie sessions work across origins. */
    credentials?: RequestCredentials;
    /** Replace the HTTP call entirely, e.g. to go through your own API client. */
    createTicket?: (payload: TicketPayload) => Promise<TicketResponse>;
    fetch?: typeof fetch;
}
interface Labels {
    title: string;
    subtitle: string;
    send: string;
    back: string;
    restart: string;
    retry: string;
    open: string;
    close: string;
    inputPlaceholder: string;
    skipped: string;
    typing: string;
    /** `{{ticketId}}` is replaced with the created ticket id. */
    ticketCreated: string;
    defaultAnswer: string;
    actionError: string;
    workflowLoadError: string;
    required: string;
    invalidEmail: string;
    invalidPhone: string;
    invalidOrderId: string;
    invalidPattern: string;
}
interface EventMap {
    /** Workflow loaded and the first message is on screen. */
    ready: {
        workflow: Workflow;
    };
    open: undefined;
    close: undefined;
    message: BotMessage;
    /** A node was entered. */
    node: {
        nodeId: string;
        node: WorkflowNode;
    };
    select: {
        nodeId: string;
        option: WorkflowOption;
    };
    input: {
        nodeId: string;
        field: string;
        value: string;
    };
    action: {
        nodeId: string;
        action: WorkflowAction;
        result: ActionResultObject;
    };
    ticket: {
        ticketId: string;
        payload: TicketPayload;
        response: TicketResponse;
    };
    error: {
        error: unknown;
        nodeId: string | null;
        action?: WorkflowAction;
    };
    back: {
        nodeId: string;
    };
    restart: undefined;
    state: BotState;
}
type EventName = keyof EventMap;
type EventHandler<K extends EventName> = (payload: EventMap[K]) => void;
type EventHandlers = {
    [K in EventName]?: EventHandler<K>;
};
declare const EVENT_NAMES: readonly EventName[];
interface ControllerOptions {
    /** Workflow object, or a URL to fetch it from. Defaults to the built-in support workflow. */
    workflow?: Workflow | string;
    /** Custom action handlers, keyed by the `action.type` used in the workflow. */
    actions?: Record<string, ActionHandler>;
    /** Custom input validators, keyed by the `input.validation` name used in the workflow. */
    validators?: Record<string, Validator>;
    /** Signed-in user details. Used to pre-fill inputs and sent with tickets. */
    profile?: UserProfile;
    /** Free-form data sent with every ticket (app version, page URL, …). */
    metadata?: Record<string, unknown>;
    api?: ApiOptions;
    /** Override any user-facing text (i18n). */
    labels?: Partial<Labels>;
    /** Where to keep the conversation across page loads. Defaults to `session`. */
    persist?: "session" | "local" | false;
    storageKey?: string;
    /** Event handlers. Same as calling `.on()` for each, but never misses early events. */
    on?: EventHandlers;
}
interface Theme {
    primary?: string;
    primaryContrast?: string;
    background?: string;
    surface?: string;
    text?: string;
    mutedText?: string;
    border?: string;
    botBubble?: string;
    botBubbleText?: string;
    userBubble?: string;
    userBubbleText?: string;
    headerBackground?: string;
    headerText?: string;
    error?: string;
    fontFamily?: string;
    fontSize?: string;
    radius?: string;
    bubbleRadius?: string;
    /** Panel width. */
    width?: string;
    /** Panel height. */
    height?: string;
    shadow?: string;
    zIndex?: string | number;
    /** Distance of the floating launcher from the viewport edges. */
    offset?: string;
    launcherSize?: string;
    [token: string]: string | number | undefined;
}
interface SupportBotOptions extends ControllerOptions {
    /** Element (or selector) to render into. Optional in floating mode. */
    container?: HTMLElement | string;
    /** `floating` – launcher bubble + popup panel. `inline` – fills the container. Defaults to `floating` without a container, `inline` with one. */
    mode?: "floating" | "inline";
    position?: "bottom-right" | "bottom-left";
    /** Start with the floating panel open. */
    open?: boolean;
    /** Render the built-in launcher bubble. Set to false to open the panel from your own button. */
    launcher?: boolean;
    showHeader?: boolean;
    theme?: Theme;
    colorScheme?: "light" | "dark" | "auto";
    /** Extra CSS appended after the built-in styles. */
    customCss?: string;
    /** Render inside a shadow root for style isolation. Defaults to true. */
    shadow?: boolean;
    /** Return a node to replace the content of a message bubble. */
    renderMessage?: (message: BotMessage) => Node | string | null | undefined | void;
}

/** The built-in Oneplay support workflow, used when no `workflow` option is given. */
declare const defaultWorkflow: Workflow;
type SubmitResult = {
    ok: true;
} | {
    ok: false;
    error: string | null;
};
/**
 * Headless support bot: owns the workflow, the conversation and all side effects,
 * but renders nothing. The built-in widget is one consumer; use it directly to
 * build a fully custom UI.
 */
declare class SupportBotController {
    /** Resolves once the workflow is loaded and the first message has been posted. Never rejects. */
    readonly ready: Promise<void>;
    private readonly options;
    private readonly emitter;
    private labels;
    private profile;
    private metadata;
    private workflow;
    private engine;
    private store;
    private messages;
    private status;
    private retryFn;
    /** Bumped whenever in-flight async work must be abandoned (restart, reload, destroy). */
    private epoch;
    private sequence;
    private validating;
    private state;
    constructor(options?: ControllerOptions);
    getState(): BotState;
    getLabels(): Readonly<Labels>;
    getWorkflow(): Workflow | null;
    on<K extends EventName>(event: K, handler: EventHandler<K>): () => void;
    /** Emit an event to listeners. Used by UI layers for `open` / `close`. */
    emit<K extends EventName>(event: K, payload: EventMap[K]): void;
    /** Shorthand for `on("state", …)`. */
    subscribe(listener: (state: BotState) => void): () => void;
    selectOption(optionId: string): Promise<void>;
    /** Validates and submits the answer for the current input node. */
    submitInput(rawValue: string): Promise<SubmitResult>;
    /** Value to pre-fill the current input with, taken from earlier answers or the profile. */
    getInputDefault(): string;
    back(): void;
    restart(): void;
    /** Re-runs whatever failed last (an action, or loading the workflow). */
    retry(): Promise<void>;
    setProfile(profile: UserProfile | null | undefined): void;
    setMetadata(metadata: Record<string, unknown> | null | undefined): void;
    /** Replaces the label overrides; anything not given falls back to the defaults. */
    setLabels(labels: Partial<Labels> | null | undefined): void;
    destroy(): void;
    private install;
    private loadRemote;
    private begin;
    private enterCurrent;
    private runAction;
    private actionContext;
    private validate;
    private format;
    private pushMessage;
    /** Moves to a settled status. Only settled states are persisted, so a reload never resumes mid-action. */
    private setStatus;
    private publish;
    private computeState;
}

interface SupportBotInstance {
    /** The headless controller behind the widget. */
    readonly controller: SupportBotController;
    /** Host element the widget is rendered into. */
    readonly element: HTMLElement;
    /** Resolves once the workflow is loaded and the first message is shown. */
    readonly ready: Promise<void>;
    open(): void;
    close(): void;
    toggle(): void;
    isOpen(): boolean;
    restart(): void;
    back(): void;
    getState(): BotState;
    setProfile(profile: UserProfile | null | undefined): void;
    setMetadata(metadata: Record<string, unknown> | null | undefined): void;
    setLabels(labels: Partial<Labels> | null | undefined): void;
    setTheme(theme: Theme | null | undefined): void;
    setColorScheme(scheme: "light" | "dark" | "auto"): void;
    on<K extends EventName>(event: K, handler: EventHandler<K>): () => void;
    destroy(): void;
}
/** Creates the support bot widget. With no `container`, it renders a floating launcher on the page. */
declare function createSupportBot(options?: SupportBotOptions): SupportBotInstance;

export { type ActionHandler as A, type BotMessage as B, type ControllerOptions as C, EVENT_NAMES as E, type InputType as I, type Labels as L, type SupportBotOptions as S, type Theme as T, type UserProfile as U, type Validator as V, type Workflow as W, type SupportBotInstance as a, type WorkflowNode as b, type WorkflowOption as c, type ApiEnvironment as d, type ActionContext as e, type ActionResult as f, type ActionResultObject as g, type ApiOptions as h, type BotState as i, type BotStatus as j, type EventHandler as k, type EventHandlers as l, type EventMap as m, type EventName as n, type SubmitResult as o, SupportBotController as p, type TicketPayload as q, type TicketResponse as r, type ValidatorContext as s, type WorkflowAction as t, type WorkflowInput as u, createSupportBot as v, defaultWorkflow as w };
