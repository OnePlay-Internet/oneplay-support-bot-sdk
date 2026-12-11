import { SupportBotController } from "../controller";
import type {
  BotMessage,
  BotState,
  EventHandler,
  EventName,
  Labels,
  SupportBotOptions,
  Theme,
  UserProfile,
  WorkflowInput
} from "../types";
import { STYLES } from "./styles";

export interface SupportBotInstance {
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

const ICON_CHAT =
  '<svg class="osb-icon-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.7 8.7 0 0 1-3.8-.9L3 20.5l1.7-5A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>';
const ICON_CLOSE =
  '<svg class="osb-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const STYLE_MARKER = "data-oneplay-support-bot-styles";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  name: string,
  attributes: Record<string, string> = {}
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = `osb-${name}`;
  node.setAttribute("part", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function toCssVariable(token: string): string {
  return token.startsWith("--") ? token : `--osb-${token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

function resolveContainer(container: SupportBotOptions["container"]): HTMLElement | null {
  if (!container) return null;
  if (typeof container !== "string") return container;
  const found = document.querySelector<HTMLElement>(container);
  if (!found) throw new Error(`Support bot container '${container}' was not found.`);
  return found;
}

/** Creates the support bot widget. With no `container`, it renders a floating launcher on the page. */
export function createSupportBot(options: SupportBotOptions = {}): SupportBotInstance {
  if (typeof document === "undefined") {
    throw new Error("createSupportBot() needs a browser. Call it on the client (e.g. inside useEffect / ngAfterViewInit).");
  }

  const container = resolveContainer(options.container);
  const mode = options.mode ?? (container ? "inline" : "floating");
  const floating = mode === "floating";
  // Created before touching the DOM so an invalid workflow leaves the page untouched.
  const controller = new SupportBotController(options);

  const host = container ?? document.body.appendChild(document.createElement("div"));
  if (!container) host.setAttribute("data-oneplay-support-bot", "");
  const useShadow = options.shadow !== false && typeof host.attachShadow === "function";
  const mount: ShadowRoot | HTMLElement = useShadow ? (host.shadowRoot ?? host.attachShadow({ mode: "open" })) : host;
  const ownedNodes: Element[] = [];

  /* ------------------------------ styles ------------------------------ */
  if (useShadow) {
    mount.replaceChildren();
    const style = document.createElement("style");
    style.textContent = STYLES;
    mount.appendChild(style);
  } else if (!document.head.querySelector(`style[${STYLE_MARKER}]`)) {
    const style = document.createElement("style");
    style.setAttribute(STYLE_MARKER, "");
    style.textContent = STYLES;
    document.head.appendChild(style);
  }
  if (options.customCss) {
    const style = document.createElement("style");
    style.textContent = options.customCss;
    (useShadow ? mount : document.head).appendChild(style);
    ownedNodes.push(style);
  }

  /* ----------------------------- skeleton ----------------------------- */
  const root = el("div", "root", {
    "data-mode": mode,
    "data-position": options.position ?? "bottom-right",
    "data-scheme": options.colorScheme ?? "light"
  });
  ownedNodes.push(root);

  const panel = el("section", "panel", floating ? { role: "dialog" } : { role: "region" });
  const header = el("header", "header");
  const heading = el("div", "heading");
  const title = el("h2", "title");
  const subtitle = el("p", "subtitle");
  heading.append(title, subtitle);
  header.append(heading);
  const closeButton = el("button", "close", { type: "button" });
  closeButton.innerHTML = ICON_CLOSE;
  if (floating) header.append(closeButton);
  if (options.showHeader === false) {
    header.hidden = true;
    root.setAttribute("data-header", "false");
  }

  const messageList = el("div", "messages", { role: "log", "aria-live": "polite" });
  const typing = el("div", "message", { "data-sender": "bot", "data-typing": "", role: "status" });
  typing.setAttribute("part", "message message-bot typing");
  const dots = document.createElement("span");
  dots.className = "osb-typing";
  dots.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
  typing.append(dots);

  const footer = el("footer", "footer");
  const optionList = el("div", "options");
  const form = el("form", "form", { novalidate: "" });
  const errorText = el("p", "error", { role: "alert" });
  const errorId = `osb-error-${Math.random().toString(36).slice(2, 8)}`;
  errorText.id = errorId;
  const controls = el("div", "controls");
  const backButton = el("button", "control", { type: "button", "data-action": "back" });
  const restartButton = el("button", "control", { type: "button", "data-action": "restart" });
  controls.append(backButton, restartButton);
  footer.append(optionList, form, controls);
  panel.append(header, messageList, footer);

  let launcher: HTMLButtonElement | null = null;
  if (floating && options.launcher !== false) {
    launcher = el("button", "launcher", { type: "button", "aria-haspopup": "dialog" });
    launcher.innerHTML = ICON_CHAT + ICON_CLOSE;
    root.append(panel, launcher);
  } else {
    if (floating) root.setAttribute("data-launcher", "false");
    root.append(panel);
  }
  mount.appendChild(root);

  /* ------------------------------ theming ----------------------------- */
  let appliedTokens: string[] = [];
  function setTheme(theme: Theme | null | undefined): void {
    for (const name of appliedTokens) root.style.removeProperty(name);
    appliedTokens = [];
    for (const [token, value] of Object.entries(theme ?? {})) {
      if (value === undefined || value === null || value === "") continue;
      const name = toCssVariable(token);
      root.style.setProperty(name, String(value));
      appliedTokens.push(name);
    }
  }
  setTheme(options.theme);

  /* ----------------------------- rendering ---------------------------- */
  let renderedMessages: readonly BotMessage[] = [];
  let interactionKey = "";
  let currentField: HTMLInputElement | HTMLTextAreaElement | null = null;
  let submitting = false;
  // Only move focus once the user has started using the widget, never on page load.
  let engaged = false;
  let isOpen = floating ? Boolean(options.open) : true;
  let destroyed = false;

  function createBubble(message: BotMessage): HTMLElement {
    const bubble = el("div", "message", { "data-sender": message.sender, "data-kind": message.kind });
    bubble.setAttribute("part", `message message-${message.sender}${message.kind === "error" ? " message-error" : ""}`);
    const custom = options.renderMessage?.(message);
    if (custom && typeof custom === "object") bubble.append(custom);
    else bubble.textContent = typeof custom === "string" ? custom : message.text;
    return bubble;
  }

  function renderMessages(state: BotState): void {
    const { messages } = state;
    const isAppend =
      renderedMessages.length <= messages.length && renderedMessages.every((item, index) => item.id === messages[index].id);
    if (!isAppend) {
      messageList.replaceChildren();
      renderedMessages = [];
    }
    const showTyping = state.status === "busy" || state.status === "loading";
    const changed = renderedMessages.length !== messages.length || showTyping !== typing.isConnected;
    // Animate messages as they arrive, but not a whole restored conversation at once.
    const animate = renderedMessages.length > 0 || messages.length === 1;
    for (let index = renderedMessages.length; index < messages.length; index++) {
      const bubble = createBubble(messages[index]);
      bubble.toggleAttribute("data-enter", animate);
      messageList.appendChild(bubble);
    }
    renderedMessages = messages;
    if (showTyping) messageList.appendChild(typing);
    else typing.remove();
    if (changed) messageList.scrollTop = messageList.scrollHeight;
  }

  function showError(message: string | null): void {
    errorText.textContent = message ?? "";
    errorText.hidden = !message;
    if (!currentField) return;
    if (message) {
      currentField.setAttribute("aria-invalid", "true");
      currentField.setAttribute("aria-describedby", errorId);
    } else {
      currentField.removeAttribute("aria-invalid");
      currentField.removeAttribute("aria-describedby");
    }
  }

  function buildField(input: WorkflowInput, labels: Readonly<Labels>): HTMLInputElement | HTMLTextAreaElement {
    const placeholder = input.placeholder ?? labels.inputPlaceholder;
    let field: HTMLInputElement | HTMLTextAreaElement;
    if (input.type === "textarea") {
      field = el("textarea", "input", { rows: "3" });
      field.addEventListener("keydown", (event) => {
        const keyEvent = event as KeyboardEvent;
        if (keyEvent.key !== "Enter" || keyEvent.shiftKey || keyEvent.isComposing) return;
        keyEvent.preventDefault();
        void submit();
      });
    } else {
      field = el("input", "input", { type: input.type ?? "text" });
      if (input.type === "email") field.setAttribute("autocomplete", "email");
      if (input.type === "tel") field.setAttribute("autocomplete", "tel");
    }
    field.name = input.field;
    field.placeholder = placeholder;
    field.setAttribute("aria-label", placeholder);
    field.value = controller.getInputDefault();
    field.addEventListener("input", () => showError(null));
    return field;
  }

  function renderInteraction(state: BotState, labels: Readonly<Labels>): void {
    const kind = state.status === "error" ? "error" : state.status === "ready" ? "ready" : "pending";
    const key = `${kind}|${state.nodeId}`;
    if (key !== interactionKey) {
      interactionKey = key;
      optionList.replaceChildren();
      form.replaceChildren();
      currentField = null;
      showError(null);

      if (kind === "error" && state.canRetry) {
        const retry = el("button", "option", { type: "button", "data-action": "retry" });
        retry.textContent = labels.retry;
        retry.addEventListener("click", () => void controller.retry());
        optionList.append(retry);
      } else if (kind === "ready" && state.node?.options) {
        for (const option of state.node.options) {
          const button = el("button", "option", { type: "button", "data-option-id": option.id });
          button.textContent = option.label;
          button.addEventListener("click", () => void controller.selectOption(option.id));
          optionList.append(button);
        }
      } else if (kind === "ready" && state.node?.input) {
        currentField = buildField(state.node.input, labels);
        const send = el("button", "send", { type: "submit" });
        send.textContent = labels.send;
        form.append(currentField, send, errorText);
      }
      // Unhide before focusing: a hidden field cannot take focus.
      optionList.hidden = optionList.childElementCount === 0;
      form.hidden = currentField === null;
      if (engaged && isOpen) focusInteraction();
    }
    backButton.disabled = !state.canGoBack;
    restartButton.disabled = state.status === "loading";
  }

  function focusInteraction(): void {
    const target = currentField ?? optionList.querySelector<HTMLElement>("button");
    target?.focus({ preventScroll: true });
  }

  function render(): void {
    if (destroyed) return;
    const state = controller.getState();
    const labels = controller.getLabels();
    title.textContent = labels.title;
    subtitle.textContent = labels.subtitle;
    subtitle.hidden = !labels.subtitle;
    panel.setAttribute("aria-label", labels.title);
    closeButton.setAttribute("aria-label", labels.close);
    typing.setAttribute("aria-label", labels.typing);
    backButton.textContent = labels.back;
    restartButton.textContent = labels.restart;
    if (launcher) {
      launcher.setAttribute("aria-label", isOpen ? labels.close : labels.open);
      launcher.setAttribute("aria-expanded", String(isOpen));
    }
    root.toggleAttribute("data-open", isOpen);
    root.setAttribute("data-status", state.status);
    renderMessages(state);
    renderInteraction(state, labels);
  }

  async function submit(): Promise<void> {
    const field = currentField;
    if (!field || submitting) return;
    submitting = true;
    let result;
    try {
      result = await controller.submitInput(field.value);
    } finally {
      submitting = false;
    }
    if (field !== currentField) return; // The workflow moved on and the form was rebuilt.
    if (result.ok) {
      field.value = "";
    } else if (result.error) {
      showError(result.error);
      field.focus({ preventScroll: true });
    }
  }

  /* --------------------------- open / close --------------------------- */
  function setOpen(next: boolean): void {
    if (!floating || destroyed || next === isOpen) return;
    isOpen = next;
    render();
    controller.emit(next ? "open" : "close", undefined);
    if (next) {
      engaged = true;
      messageList.scrollTop = messageList.scrollHeight;
      focusInteraction();
    } else {
      // Hand focus back to the launcher if it was inside the panel that just closed.
      const active = useShadow ? (mount as ShadowRoot).activeElement : document.activeElement;
      if (active && panel.contains(active)) launcher?.focus({ preventScroll: true });
    }
  }

  /* ------------------------------ events ------------------------------ */
  root.addEventListener("pointerdown", () => (engaged = true));
  root.addEventListener("keydown", (event) => {
    engaged = true;
    if (event.key === "Escape" && floating && isOpen) setOpen(false);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    engaged = true;
    void submit();
  });
  backButton.addEventListener("click", () => controller.back());
  restartButton.addEventListener("click", () => controller.restart());
  closeButton.addEventListener("click", () => setOpen(false));
  launcher?.addEventListener("click", () => setOpen(!isOpen));

  const unsubscribe = controller.subscribe(render);
  render();

  return {
    controller,
    element: host,
    ready: controller.ready,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen),
    isOpen: () => isOpen,
    restart: () => controller.restart(),
    back: () => controller.back(),
    getState: () => controller.getState(),
    setProfile: (profile) => controller.setProfile(profile),
    setMetadata: (metadata) => controller.setMetadata(metadata),
    setLabels(labels) {
      interactionKey = ""; // Labels are baked into the buttons; rebuild them.
      controller.setLabels(labels);
    },
    setTheme,
    setColorScheme: (scheme) => root.setAttribute("data-scheme", scheme),
    on: (event, handler) => controller.on(event, handler),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unsubscribe();
      controller.destroy();
      for (const node of ownedNodes) node.remove();
      if (useShadow) mount.replaceChildren();
      if (!container) host.remove();
    }
  };
}
