import { builtinActions } from "./actions";
import { createTicket, fetchWorkflow, resolveApiBaseUrl } from "./api";
import { Emitter } from "./emitter";
import { defaultLabels } from "./labels";
import { createConversationStore, type ConversationStore } from "./store";
import { formatTemplate } from "./template";
import type {
  ActionContext,
  ActionResultObject,
  BotMessage,
  BotState,
  BotStatus,
  ControllerOptions,
  EventHandler,
  EventMap,
  EventName,
  Labels,
  TicketPayload,
  UserProfile,
  Workflow,
  WorkflowInput,
  WorkflowNode
} from "./types";
import { EVENT_NAMES } from "./types";
import { builtinValidators } from "./validators";
import defaultWorkflowJson from "./workflow/default-workflow.json";
import { createWorkflowEngine, type WorkflowEngine } from "./workflow/engine";
import { validateWorkflow } from "./workflow/validate";

/** The built-in Oneplay support workflow, used when no `workflow` option is given. */
export const defaultWorkflow = defaultWorkflowJson as unknown as Workflow;

const MAX_AUTO_HOPS = 25;
const NO_STORE: ConversationStore = { load: () => null, save: () => {}, clear: () => {} };

export type SubmitResult = { ok: true } | { ok: false; error: string | null };

/**
 * Headless support bot: owns the workflow, the conversation and all side effects,
 * but renders nothing. The built-in widget is one consumer; use it directly to
 * build a fully custom UI.
 */
export class SupportBotController {
  /** Resolves once the workflow is loaded and the first message has been posted. Never rejects. */
  readonly ready: Promise<void>;

  private readonly options: ControllerOptions;
  private readonly emitter = new Emitter();
  private labels: Labels;
  private profile: UserProfile;
  private metadata: Record<string, unknown>;
  private workflow: Workflow | null = null;
  private engine: WorkflowEngine | null = null;
  private store: ConversationStore = NO_STORE;
  private messages: BotMessage[] = [];
  private status: BotStatus = "loading";
  private retryFn: (() => Promise<void>) | null = null;
  /** Bumped whenever in-flight async work must be abandoned (restart, reload, destroy). */
  private epoch = 0;
  private sequence = 0;
  private validating = false;
  private state: BotState;

  constructor(options: ControllerOptions = {}) {
    // Fail at setup, not on the first ticket, when the environment is misspelled.
    if (!options.api?.createTicket) resolveApiBaseUrl(options.api);
    this.options = options;
    this.labels = { ...defaultLabels, ...options.labels };
    this.profile = { ...options.profile };
    this.metadata = { ...options.metadata };
    for (const name of EVENT_NAMES) {
      const handler = options.on?.[name];
      if (handler) this.emitter.on(name, handler as EventHandler<typeof name>);
    }
    this.state = this.computeState();

    const source = options.workflow ?? defaultWorkflow;
    if (typeof source === "string") {
      this.ready = this.loadRemote(source);
    } else {
      // Validate synchronously so a broken workflow fails loudly at the call site.
      this.install(source);
      const epoch = this.epoch;
      this.ready = Promise.resolve().then(() => this.begin(epoch));
    }
  }

  /* ------------------------------ public API ------------------------------ */

  getState(): BotState {
    return this.state;
  }

  getLabels(): Readonly<Labels> {
    return this.labels;
  }

  getWorkflow(): Workflow | null {
    return this.workflow;
  }

  on<K extends EventName>(event: K, handler: EventHandler<K>): () => void {
    return this.emitter.on(event, handler);
  }

  /** Emit an event to listeners. Used by UI layers for `open` / `close`. */
  emit<K extends EventName>(event: K, payload: EventMap[K]): void {
    this.emitter.emit(event, payload);
  }

  /** Shorthand for `on("state", …)`. */
  subscribe(listener: (state: BotState) => void): () => void {
    return this.emitter.on("state", listener);
  }

  async selectOption(optionId: string): Promise<void> {
    const engine = this.engine;
    if (!engine || this.status !== "ready") return;
    const { nodeId, node } = engine.snapshot();
    const option = node.options?.find((item) => item.id === optionId);
    if (!option) throw new Error(`Invalid option '${optionId}' for node '${nodeId}'.`);
    const epoch = this.epoch;
    this.pushMessage("user", option.label, "text", nodeId);
    engine.chooseOption(optionId);
    this.emitter.emit("select", { nodeId, option });
    await this.enterCurrent(epoch, 0);
  }

  /** Validates and submits the answer for the current input node. */
  async submitInput(rawValue: string): Promise<SubmitResult> {
    const engine = this.engine;
    if (!engine || this.status !== "ready" || this.validating) return { ok: false, error: null };
    const { nodeId, node } = engine.snapshot();
    const input = node.input;
    if (!input) throw new Error(`Node '${nodeId}' does not accept input.`);

    const value = String(rawValue ?? "").trim();
    if (!value && !input.optional) return { ok: false, error: this.labels.required };

    const epoch = this.epoch;
    if (value) {
      this.validating = true;
      let error: string | null;
      try {
        error = await this.validate(input, value, nodeId);
      } catch (cause) {
        this.emitter.emit("error", { error: cause, nodeId });
        error = this.labels.actionError;
      } finally {
        this.validating = false;
      }
      if (epoch !== this.epoch) return { ok: false, error: null };
      if (error) return { ok: false, error };
    }

    this.pushMessage("user", value || this.labels.skipped, "text", nodeId);
    engine.submitInput(value);
    this.emitter.emit("input", { nodeId, field: input.field, value });
    await this.enterCurrent(epoch, 0);
    return { ok: true };
  }

  /** Value to pre-fill the current input with, taken from earlier answers or the profile. */
  getInputDefault(): string {
    const snapshot = this.engine?.snapshot();
    const input = snapshot?.node.input;
    if (!snapshot || !input || input.prefill === false) return "";
    const value = snapshot.collectedData[input.field] ?? this.profile[input.field];
    return value === undefined || value === null ? "" : String(value);
  }

  back(): void {
    const engine = this.engine;
    if (!engine || (this.status !== "ready" && this.status !== "error")) return;
    if (!engine.goBack()) return;
    this.retryFn = null;
    const { nodeId, node } = engine.snapshot();
    this.pushMessage("bot", this.format(node.message), "text", nodeId);
    this.emitter.emit("back", { nodeId });
    this.setStatus("ready");
  }

  restart(): void {
    if (!this.engine) {
      void this.retry();
      return;
    }
    const epoch = ++this.epoch;
    this.engine.restart();
    this.messages = [];
    this.retryFn = null;
    this.store.clear();
    this.emitter.emit("restart", undefined);
    void this.enterCurrent(epoch, 0);
  }

  /** Re-runs whatever failed last (an action, or loading the workflow). */
  async retry(): Promise<void> {
    const retryFn = this.retryFn;
    if (this.status !== "error" || !retryFn) return;
    this.retryFn = null;
    await retryFn();
  }

  setProfile(profile: UserProfile | null | undefined): void {
    this.profile = { ...profile };
    this.publish();
  }

  setMetadata(metadata: Record<string, unknown> | null | undefined): void {
    this.metadata = { ...metadata };
  }

  /** Replaces the label overrides; anything not given falls back to the defaults. */
  setLabels(labels: Partial<Labels> | null | undefined): void {
    this.labels = { ...defaultLabels, ...labels };
    this.publish();
  }

  destroy(): void {
    this.epoch++;
    this.emitter.clear();
  }

  /* ------------------------------- internals ------------------------------ */

  private install(workflow: Workflow): void {
    validateWorkflow(workflow, {
      actions: [...Object.keys(builtinActions), ...Object.keys(this.options.actions ?? {})],
      validators: [...Object.keys(builtinValidators), ...Object.keys(this.options.validators ?? {})]
    });
    this.workflow = workflow;
    this.engine = createWorkflowEngine(workflow);
    this.store = createConversationStore(
      this.options.persist ?? "session",
      this.options.storageKey ?? `oneplay-support-bot:${workflow.id ?? "default"}`
    );
  }

  private async loadRemote(url: string): Promise<void> {
    const epoch = ++this.epoch;
    this.retryFn = null;
    this.messages = [];
    this.setStatus("loading");
    try {
      const workflow = await fetchWorkflow(this.options.api, url);
      if (epoch !== this.epoch) return;
      this.install(workflow);
    } catch (error) {
      if (epoch !== this.epoch) return;
      console.error("[support-bot] Unable to load workflow:", error);
      this.retryFn = () => this.loadRemote(url);
      this.pushMessage("bot", this.labels.workflowLoadError, "error");
      this.setStatus("error");
      this.emitter.emit("error", { error, nodeId: null });
      return;
    }
    await this.begin(epoch);
  }

  private async begin(epoch: number): Promise<void> {
    const engine = this.engine;
    const workflow = this.workflow;
    if (epoch !== this.epoch || !engine || !workflow) return;

    const saved = this.store.load();
    if (saved && engine.restore(saved.engine)) {
      this.messages = saved.messages;
      if (saved.failed && engine.snapshot().node.action) {
        this.retryFn = () => this.runAction(this.epoch, 0);
        this.setStatus("error");
      } else {
        this.setStatus("ready");
      }
      this.emitter.emit("ready", { workflow });
      return;
    }

    // Runs synchronously up to the first action, so the greeting is posted before `ready` fires.
    const entering = this.enterCurrent(epoch, 0);
    this.emitter.emit("ready", { workflow });
    await entering;
  }

  private async enterCurrent(epoch: number, hops: number): Promise<void> {
    const { nodeId, node } = this.engine!.snapshot();
    this.pushMessage("bot", this.format(node.message), "text", nodeId);
    this.emitter.emit("node", { nodeId, node });
    if (!node.action) {
      this.setStatus("ready");
      return;
    }
    await this.runAction(epoch, hops);
  }

  private async runAction(epoch: number, hops: number): Promise<void> {
    const engine = this.engine!;
    const workflow = this.workflow!;
    const { nodeId, node } = engine.snapshot();
    const action = node.action!;
    this.retryFn = null;
    this.setStatus("busy");

    let next: string | undefined;
    try {
      const handler = this.options.actions?.[action.type] ?? builtinActions[action.type];
      if (!handler) throw new Error(`No handler registered for action '${action.type}'.`);
      const raw = await handler(action, this.actionContext(nodeId, node, epoch));
      if (epoch !== this.epoch) return;

      const result: ActionResultObject = typeof raw === "string" ? { text: raw } : (raw ?? {});
      next = result.next ?? node.next;
      if (next !== undefined && !workflow.nodes[next]) {
        throw new Error(`Action '${action.type}' pointed to unknown node '${next}'.`);
      }
      if (next !== undefined && hops >= MAX_AUTO_HOPS) {
        throw new Error("Workflow keeps auto-advancing; check for a loop of `next` nodes.");
      }
      if (result.data) engine.setData(result.data);
      if (result.text) this.pushMessage("bot", result.text, "text", nodeId);
      this.emitter.emit("action", { nodeId, action, result });
    } catch (error) {
      if (epoch !== this.epoch) return;
      this.retryFn = () => this.runAction(this.epoch, 0);
      this.pushMessage("bot", this.labels.actionError, "error", nodeId);
      this.setStatus("error");
      this.emitter.emit("error", { error, nodeId, action });
      return;
    }

    if (next === undefined) {
      this.setStatus("ready");
      return;
    }
    engine.goTo(next);
    await this.enterCurrent(epoch, hops + 1);
  }

  private actionContext(nodeId: string, node: WorkflowNode, epoch: number): ActionContext {
    const workflow = this.workflow!;
    const collectedData = this.engine!.snapshot().collectedData;
    return {
      nodeId,
      node,
      workflow,
      collectedData,
      profile: this.profile,
      metadata: this.metadata,
      labels: this.labels,
      createTicket: async (fields = {}) => {
        const payload: TicketPayload = {
          workflowContext: { workflowId: workflow.id, nodeId },
          collectedData,
          ...(Object.keys(this.profile).length > 0 ? { profile: this.profile } : {}),
          ...(Object.keys(this.metadata).length > 0 ? { metadata: this.metadata } : {}),
          ...fields
        };
        const response = await createTicket(this.options.api, payload);
        this.emitter.emit("ticket", { ticketId: response?.ticketId, payload, response });
        return response;
      },
      say: (text) => {
        if (epoch === this.epoch) this.pushMessage("bot", text, "text", nodeId);
      },
      format: (template, extra) => this.format(template, extra)
    };
  }

  private async validate(input: WorkflowInput, value: string, nodeId: string): Promise<string | null> {
    const context = {
      field: input.field,
      nodeId,
      collectedData: this.engine!.snapshot().collectedData,
      profile: this.profile,
      labels: this.labels
    };
    const names = input.validation === undefined ? [] : ([] as string[]).concat(input.validation);
    for (const name of names) {
      const validator = this.options.validators?.[name] ?? builtinValidators[name];
      if (!validator) throw new Error(`No validator registered for '${name}'.`);
      const error = await validator(value, context);
      if (error) return error;
    }
    if (input.pattern && !new RegExp(input.pattern).test(value)) {
      return input.patternMessage ?? this.labels.invalidPattern;
    }
    return null;
  }

  private format(template: string, extra?: Record<string, unknown>): string {
    return formatTemplate(template, {
      ...this.engine?.snapshot().collectedData,
      profile: this.profile,
      metadata: this.metadata,
      ...extra
    });
  }

  private pushMessage(sender: BotMessage["sender"], text: string, kind: BotMessage["kind"], nodeId?: string): void {
    const message: BotMessage = { id: `m${Date.now().toString(36)}-${++this.sequence}`, sender, text, kind, nodeId };
    this.messages = [...this.messages, message];
    this.emitter.emit("message", message);
    this.publish();
  }

  /** Moves to a settled status. Only settled states are persisted, so a reload never resumes mid-action. */
  private setStatus(status: BotStatus): void {
    this.status = status;
    if (this.engine && (status === "ready" || status === "error")) {
      this.store.save({ engine: this.engine.serialize(), messages: this.messages, failed: status === "error" });
    }
    this.publish();
  }

  private publish(): void {
    this.state = this.computeState();
    this.emitter.emit("state", this.state);
  }

  private computeState(): BotState {
    const snapshot = this.engine?.snapshot();
    const settled = this.status === "ready" || this.status === "error";
    return {
      status: this.status,
      nodeId: snapshot?.nodeId ?? null,
      node: snapshot?.node ?? null,
      messages: this.messages,
      collectedData: snapshot?.collectedData ?? {},
      canGoBack: settled && Boolean(snapshot?.canGoBack),
      canRetry: this.status === "error" && this.retryFn !== null
    };
  }
}
