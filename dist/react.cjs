"use strict";Object.defineProperty(exports, "__esModule", {value: true});




var _chunkAY5WKED7cjs = require('./chunk-AY5WKED7.cjs');

// src/react.ts








var _react = require('react');
var EVENT_PROPS = {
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
};
function structuralKey(options, omit) {
  const data = {};
  for (const [key, value] of Object.entries(options)) {
    if (typeof value !== "function" && !omit.includes(key)) data[key] = value;
  }
  return JSON.stringify(data);
}
var namesOf = (record) => Object.keys(record != null ? record : {}).sort().join(",");
function delegatingHandlers(getProps) {
  const on = {};
  for (const name of _chunkAY5WKED7cjs.EVENT_NAMES) {
    on[name] = (payload) => {
      const handler = getProps()[EVENT_PROPS[name]];
      if (typeof handler === "function") handler(payload);
    };
  }
  return on;
}
var LIVE_PROPS = ["theme", "profile", "metadata", "labels", "colorScheme", "open", "api", "actions", "validators"];
var HOST_PROPS = ["className", "style"];
var SupportBot = _react.forwardRef.call(void 0, function SupportBot2(props, ref) {
  const hostRef = _react.useRef.call(void 0, null);
  const latest = _react.useRef.call(void 0, props);
  latest.current = props;
  const [bot, setBot] = _react.useState.call(void 0, null);
  const mountKey = [
    structuralKey(props, [...LIVE_PROPS, ...HOST_PROPS]),
    namesOf(props.actions),
    namesOf(props.validators)
  ].join("|");
  _react.useEffect.call(void 0, () => {
    const host = hostRef.current;
    if (!host) return;
    const { className: _className, style: _style, ...initial } = latest.current;
    const instance = _chunkAY5WKED7cjs.createSupportBot.call(void 0, {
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
  const mounted = _react.useRef.call(void 0, null);
  _react.useEffect.call(void 0, () => {
    if (bot && mounted.current === bot) bot.setTheme(latest.current.theme);
  }, [bot, themeKey]);
  _react.useEffect.call(void 0, () => {
    if (bot && mounted.current === bot) bot.setProfile(latest.current.profile);
  }, [bot, profileKey]);
  _react.useEffect.call(void 0, () => {
    if (bot && mounted.current === bot) bot.setMetadata(latest.current.metadata);
  }, [bot, metadataKey]);
  _react.useEffect.call(void 0, () => {
    if (bot && mounted.current === bot) bot.setLabels(latest.current.labels);
  }, [bot, labelsKey]);
  _react.useEffect.call(void 0, () => {
    if (bot && mounted.current === bot) bot.setColorScheme(colorScheme != null ? colorScheme : "light");
  }, [bot, colorScheme]);
  _react.useEffect.call(void 0, () => {
    if (!bot || open === void 0) return;
    if (open) bot.open();
    else bot.close();
  }, [bot, open]);
  _react.useEffect.call(void 0, () => {
    mounted.current = bot;
  }, [bot]);
  _react.useImperativeHandle.call(void 0, ref, () => bot, [bot]);
  return _react.createElement.call(void 0, "div", {
    ref: hostRef,
    className: props.className,
    style: props.style,
    "data-oneplay-support-bot": ""
  });
});
var INITIAL_STATE = {
  status: "loading",
  nodeId: null,
  node: null,
  messages: [],
  collectedData: {},
  canGoBack: false,
  canRetry: false
};
function useSupportBot(options = {}) {
  const latest = _react.useRef.call(void 0, options);
  latest.current = options;
  const [controller, setController] = _react.useState.call(void 0, null);
  const [state, setState] = _react.useState.call(void 0, INITIAL_STATE);
  const mountKey = [
    structuralKey(options, ["profile", "metadata", "labels", "api", "actions", "validators"]),
    namesOf(options.actions),
    namesOf(options.validators)
  ].join("|");
  _react.useEffect.call(void 0, () => {
    const instance = new (0, _chunkAY5WKED7cjs.SupportBotController)({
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
  _react.useEffect.call(void 0, () => controller == null ? void 0 : controller.setProfile(latest.current.profile), [controller, profileKey]);
  _react.useEffect.call(void 0, () => controller == null ? void 0 : controller.setMetadata(latest.current.metadata), [controller, metadataKey]);
  _react.useEffect.call(void 0, () => controller == null ? void 0 : controller.setLabels(latest.current.labels), [controller, labelsKey]);
  return _react.useMemo.call(void 0, 
    () => {
      var _a;
      return {
        state,
        labels: (_a = controller == null ? void 0 : controller.getLabels()) != null ? _a : { ..._chunkAY5WKED7cjs.defaultLabels, ...latest.current.labels },
        controller,
        selectOption: async (optionId) => controller == null ? void 0 : controller.selectOption(optionId),
        submitInput: async (value) => {
          var _a2;
          return (_a2 = controller == null ? void 0 : controller.submitInput(value)) != null ? _a2 : { ok: false, error: null };
        },
        getInputDefault: () => {
          var _a2;
          return (_a2 = controller == null ? void 0 : controller.getInputDefault()) != null ? _a2 : "";
        },
        back: () => controller == null ? void 0 : controller.back(),
        restart: () => controller == null ? void 0 : controller.restart(),
        retry: async () => controller == null ? void 0 : controller.retry()
      };
    },
    [state, controller]
  );
}



exports.SupportBot = SupportBot; exports.useSupportBot = useSupportBot;
