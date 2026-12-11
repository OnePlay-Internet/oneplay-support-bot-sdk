import { EVENT_NAMES, type ApiEnvironment, type EventHandlers, type SupportBotOptions } from "./types";
import { createSupportBot, type SupportBotInstance } from "./ui/widget";

export const ELEMENT_TAG = "oneplay-support-bot";

/** Attributes understood by `<oneplay-support-bot>`. Everything else is set through properties. */
const ATTRIBUTES = [
  "environment",
  "api-key",
  "workflow-url",
  "mode",
  "position",
  "color-scheme",
  "heading",
  "subheading",
  "persist",
  "storage-key",
  "open"
] as const;

/** Properties that can be changed on a live widget without rebuilding it. */
const LIVE_PROPERTIES = ["profile", "theme", "labels", "metadata"] as const;
/** Properties that rebuild the widget when changed. */
const REBUILD_PROPERTIES = ["workflow", "actions", "validators", "api", "customCss", "renderMessage", "on"] as const;
const PROPERTIES = [...LIVE_PROPERTIES, ...REBUILD_PROPERTIES] as const;

type ElementProperties = Pick<SupportBotOptions, (typeof PROPERTIES)[number]>;

export interface SupportBotElement extends HTMLElement, ElementProperties {
  /** Set every option at once. Individual properties and attributes still take part. */
  options: SupportBotOptions;
  /** The running widget, or null before the element is connected. */
  readonly bot: SupportBotInstance | null;
  open(): void;
  close(): void;
  toggle(): void;
  restart(): void;
}

/**
 * Registers the `<oneplay-support-bot>` custom element. Safe to call more than once
 * and a no-op outside the browser. Every SDK event is re-dispatched on the element
 * as a DOM `CustomEvent` named `osb-<event>` (e.g. `osb-ticket`).
 */
export function defineSupportBotElement(tag: string = ELEMENT_TAG): void {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;

  class OneplaySupportBotElement extends HTMLElement {
    static observedAttributes = ATTRIBUTES;

    private props: SupportBotOptions = {};
    private instance: SupportBotInstance | null = null;
    private scheduled = false;

    get bot(): SupportBotInstance | null {
      return this.instance;
    }

    get options(): SupportBotOptions {
      return this.props;
    }

    set options(value: SupportBotOptions) {
      this.props = { ...value };
      this.schedule();
    }

    connectedCallback(): void {
      // Pick up properties a framework assigned before the element was upgraded.
      for (const name of ["options", ...PROPERTIES]) {
        if (Object.prototype.hasOwnProperty.call(this, name)) {
          const value = (this as Record<string, unknown>)[name];
          delete (this as Record<string, unknown>)[name];
          (this as Record<string, unknown>)[name] = value;
        }
      }
      this.schedule();
    }

    disconnectedCallback(): void {
      this.instance?.destroy();
      this.instance = null;
    }

    attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
      if (previous === value) return;
      if (this.instance && name === "open") {
        if (value === null) this.instance.close();
        else this.instance.open();
      } else if (this.instance && name === "color-scheme") {
        this.instance.setColorScheme((value ?? "light") as "light" | "dark" | "auto");
      } else {
        this.schedule();
      }
    }

    open(): void {
      this.instance?.open();
    }

    close(): void {
      this.instance?.close();
    }

    toggle(): void {
      this.instance?.toggle();
    }

    restart(): void {
      this.instance?.restart();
    }

    setProperty(name: (typeof PROPERTIES)[number], value: unknown): void {
      (this.props as Record<string, unknown>)[name] = value;
      const bot = this.instance;
      if (bot && !this.scheduled && (LIVE_PROPERTIES as readonly string[]).includes(name)) {
        if (name === "profile") bot.setProfile(this.props.profile);
        else if (name === "theme") bot.setTheme(this.props.theme);
        else if (name === "labels") bot.setLabels(this.headingLabels());
        else bot.setMetadata(this.props.metadata);
        return;
      }
      this.schedule();
    }

    private headingLabels(): SupportBotOptions["labels"] {
      const heading = this.getAttribute("heading");
      const subheading = this.getAttribute("subheading");
      return {
        ...(heading !== null ? { title: heading } : {}),
        ...(subheading !== null ? { subtitle: subheading } : {}),
        ...this.props.labels
      };
    }

    /** Batches attribute and property changes made in the same tick into one rebuild. */
    private schedule(): void {
      if (this.scheduled || !this.isConnected) return;
      this.scheduled = true;
      queueMicrotask(() => {
        this.scheduled = false;
        if (this.isConnected) this.build();
      });
    }

    private build(): void {
      this.instance?.destroy();
      this.instance = null;
      const attribute = (name: (typeof ATTRIBUTES)[number]) => this.getAttribute(name) ?? undefined;

      const on: EventHandlers = {};
      for (const name of EVENT_NAMES) {
        (on as Record<string, (payload: unknown) => void>)[name] = (payload) => {
          (this.props.on?.[name] as ((payload: unknown) => void) | undefined)?.(payload);
          this.dispatchEvent(new CustomEvent(`osb-${name}`, { detail: payload, bubbles: true, composed: true }));
        };
      }

      const environment = attribute("environment") as ApiEnvironment | undefined;
      const apiKey = attribute("api-key");
      const persist = attribute("persist");
      try {
        this.instance = createSupportBot({
          mode: attribute("mode") as SupportBotOptions["mode"],
          position: attribute("position") as SupportBotOptions["position"],
          colorScheme: attribute("color-scheme") as SupportBotOptions["colorScheme"],
          storageKey: attribute("storage-key"),
          persist: persist === undefined ? undefined : persist === "false" ? false : (persist as "session" | "local"),
          open: this.hasAttribute("open"),
          ...this.props,
          workflow: this.props.workflow ?? attribute("workflow-url"),
          api:
            environment === undefined && apiKey === undefined
              ? this.props.api
              : { ...(environment !== undefined ? { environment } : {}), ...(apiKey !== undefined ? { key: apiKey } : {}), ...this.props.api },
          labels: this.headingLabels(),
          on,
          container: this
        });
      } catch (error) {
        console.error("[support-bot]", error);
        this.dispatchEvent(new CustomEvent("osb-error", { detail: { error, nodeId: null }, bubbles: true, composed: true }));
      }
    }
  }

  for (const name of PROPERTIES) {
    Object.defineProperty(OneplaySupportBotElement.prototype, name, {
      configurable: true,
      enumerable: true,
      get(this: OneplaySupportBotElement) {
        return this.options[name];
      },
      set(this: OneplaySupportBotElement, value: unknown) {
        this.setProperty(name, value);
      }
    });
  }

  customElements.define(tag, OneplaySupportBotElement);
}

defineSupportBotElement();
