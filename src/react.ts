import {
  createElement,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from "react";
import { SupportBotController, type SubmitResult } from "./controller";
import { defaultLabels } from "./labels";
import {
  EVENT_NAMES,
  type BotState,
  type ControllerOptions,
  type EventHandler,
  type EventHandlers,
  type EventName,
  type Labels,
  type SupportBotOptions
} from "./types";
import { createSupportBot, type SupportBotInstance } from "./ui/widget";

export type { SupportBotInstance } from "./ui/widget";
export type * from "./types";

const EVENT_PROPS = {
  ready: "onReady",
  open: "onOpen",
  close: "onClose",
  message: "onMessage",
  node: "onNode",
  select: "onSelect",
  input: "onInput",
  action: "onAction",
  ticket: "onTicket",
  error: "onError",
  back: "onBack",
  restart: "onRestart",
  state: "onStateChange"
} as const satisfies Record<EventName, string>;

type EventProps = { [K in EventName as (typeof EVENT_PROPS)[K]]?: EventHandler<K> };

export interface SupportBotProps extends Omit<SupportBotOptions, "container" | "on">, EventProps {
  /** Applied to the host `<div>` the widget renders into. */
  className?: string;
  style?: CSSProperties;
}

/** Options that are plain data and can be compared by value to decide when to rebuild. */
function structuralKey(options: object, omit: readonly string[]): string {
  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(options)) {
    if (typeof value !== "function" && !omit.includes(key)) data[key] = value;
  }
  return JSON.stringify(data);
}

const namesOf = (record: object | undefined) => Object.keys(record ?? {}).sort().join(",");

function delegatingHandlers(getProps: () => object): EventHandlers {
  const on: EventHandlers = {};
  for (const name of EVENT_NAMES) {
    (on as Record<string, (payload: unknown) => void>)[name] = (payload) => {
      const handler = (getProps() as Record<string, unknown>)[EVENT_PROPS[name]];
      if (typeof handler === "function") handler(payload);
    };
  }
  return on;
}

const LIVE_PROPS = ["theme", "profile", "metadata", "labels", "colorScheme", "open", "api", "actions", "validators"] as const;
const HOST_PROPS = ["className", "style"] as const;

/**
 * The support bot as a React component.
 *
 * Handlers (`actions`, `validators`, `api`, `on*`, `renderMessage`) are always read
 * from the latest render, so inline functions never reset the conversation. The
 * widget is only rebuilt when the workflow or a layout option actually changes.
 */
export const SupportBot = forwardRef<SupportBotInstance | null, SupportBotProps>(function SupportBot(props, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const [bot, setBot] = useState<SupportBotInstance | null>(null);

  const mountKey = [
    structuralKey(props, [...LIVE_PROPS, ...HOST_PROPS]),
    namesOf(props.actions),
    namesOf(props.validators)
  ].join("|");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const { className: _className, style: _style, ...initial } = latest.current;
    const instance = createSupportBot({
      ...initial,
      container: host,
      on: delegatingHandlers(() => latest.current),
      // Getters keep these pointing at the latest render without rebuilding.
      get api() {
        return latest.current.api;
      },
      get actions() {
        return latest.current.actions;
      },
      get validators() {
        return latest.current.validators;
      },
      get renderMessage() {
        return latest.current.renderMessage;
      }
    });
    setBot(instance);
    return () => {
      instance.destroy();
      setBot(null);
    };
  }, [mountKey]);

  const { theme, profile, metadata, labels, colorScheme, open } = props;
  const themeKey = JSON.stringify(theme);
  const profileKey = JSON.stringify(profile);
  const metadataKey = JSON.stringify(metadata);
  const labelsKey = JSON.stringify(labels);
  const mounted = useRef<SupportBotInstance | null>(null);

  // The initial values are passed to createSupportBot; these only push later changes.
  useEffect(() => {
    if (bot && mounted.current === bot) bot.setTheme(latest.current.theme);
  }, [bot, themeKey]);
  useEffect(() => {
    if (bot && mounted.current === bot) bot.setProfile(latest.current.profile);
  }, [bot, profileKey]);
  useEffect(() => {
    if (bot && mounted.current === bot) bot.setMetadata(latest.current.metadata);
  }, [bot, metadataKey]);
  useEffect(() => {
    if (bot && mounted.current === bot) bot.setLabels(latest.current.labels);
  }, [bot, labelsKey]);
  useEffect(() => {
    if (bot && mounted.current === bot) bot.setColorScheme(colorScheme ?? "light");
  }, [bot, colorScheme]);
  useEffect(() => {
    if (!bot || open === undefined) return;
    if (open) bot.open();
    else bot.close();
  }, [bot, open]);
  useEffect(() => {
    mounted.current = bot;
  }, [bot]);

  useImperativeHandle<SupportBotInstance | null, SupportBotInstance | null>(ref, () => bot, [bot]);

  return createElement("div", {
    ref: hostRef,
    className: props.className,
    style: props.style,
    "data-oneplay-support-bot": ""
  });
});

/* ------------------------------------------------------------------ */
/* Headless hook                                                       */
/* ------------------------------------------------------------------ */

export interface UseSupportBotOptions extends Omit<ControllerOptions, "on">, EventProps {}

export interface UseSupportBotResult {
  state: BotState;
  labels: Readonly<Labels>;
  /** Null until the effect that creates it has run (always null during SSR). */
  controller: SupportBotController | null;
  selectOption(optionId: string): Promise<void>;
  submitInput(value: string): Promise<SubmitResult>;
  getInputDefault(): string;
  back(): void;
  restart(): void;
  retry(): Promise<void>;
}

const INITIAL_STATE: BotState = {
  status: "loading",
  nodeId: null,
  node: null,
  messages: [],
  collectedData: {},
  canGoBack: false,
  canRetry: false
};

/**
 * Headless support bot for building a completely custom UI: you render
 * `state.messages`, `state.node.options` / `state.node.input`, and call the
 * returned functions.
 */
export function useSupportBot(options: UseSupportBotOptions = {}): UseSupportBotResult {
  const latest = useRef(options);
  latest.current = options;
  const [controller, setController] = useState<SupportBotController | null>(null);
  const [state, setState] = useState<BotState>(INITIAL_STATE);

  const mountKey = [
    structuralKey(options, ["profile", "metadata", "labels", "api", "actions", "validators"]),
    namesOf(options.actions),
    namesOf(options.validators)
  ].join("|");

  useEffect(() => {
    const instance = new SupportBotController({
      ...latest.current,
      on: delegatingHandlers(() => latest.current),
      get api() {
        return latest.current.api;
      },
      get actions() {
        return latest.current.actions;
      },
      get validators() {
        return latest.current.validators;
      }
    });
    setController(instance);
    setState(instance.getState());
    const unsubscribe = instance.subscribe(setState);
    return () => {
      unsubscribe();
      instance.destroy();
      setController(null);
      setState(INITIAL_STATE);
    };
  }, [mountKey]);

  const profileKey = JSON.stringify(options.profile);
  const metadataKey = JSON.stringify(options.metadata);
  const labelsKey = JSON.stringify(options.labels);
  useEffect(() => controller?.setProfile(latest.current.profile), [controller, profileKey]);
  useEffect(() => controller?.setMetadata(latest.current.metadata), [controller, metadataKey]);
  useEffect(() => controller?.setLabels(latest.current.labels), [controller, labelsKey]);

  return useMemo(
    () => ({
      state,
      labels: controller?.getLabels() ?? { ...defaultLabels, ...latest.current.labels },
      controller,
      selectOption: async (optionId) => controller?.selectOption(optionId),
      submitInput: async (value) => controller?.submitInput(value) ?? { ok: false, error: null },
      getInputDefault: () => controller?.getInputDefault() ?? "",
      back: () => controller?.back(),
      restart: () => controller?.restart(),
      retry: async () => controller?.retry()
    }),
    [state, controller]
  );
}
