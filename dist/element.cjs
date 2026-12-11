"use strict";Object.defineProperty(exports, "__esModule", {value: true});


var _chunkDPVL3QH6cjs = require('./chunk-DPVL3QH6.cjs');

// src/element.ts
var ELEMENT_TAG = "oneplay-support-bot";
var ATTRIBUTES = [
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
];
var LIVE_PROPERTIES = ["profile", "theme", "labels", "metadata"];
var REBUILD_PROPERTIES = ["workflow", "actions", "validators", "api", "customCss", "renderMessage", "on"];
var PROPERTIES = [...LIVE_PROPERTIES, ...REBUILD_PROPERTIES];
function defineSupportBotElement(tag = ELEMENT_TAG) {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;
  class OneplaySupportBotElement extends HTMLElement {
    constructor() {
      super(...arguments);
      this.props = {};
      this.instance = null;
      this.scheduled = false;
    }
    get bot() {
      return this.instance;
    }
    get options() {
      return this.props;
    }
    set options(value) {
      this.props = { ...value };
      this.schedule();
    }
    connectedCallback() {
      for (const name of ["options", ...PROPERTIES]) {
        if (Object.prototype.hasOwnProperty.call(this, name)) {
          const value = this[name];
          delete this[name];
          this[name] = value;
        }
      }
      this.schedule();
    }
    disconnectedCallback() {
      var _a;
      (_a = this.instance) == null ? void 0 : _a.destroy();
      this.instance = null;
    }
    attributeChangedCallback(name, previous, value) {
      if (previous === value) return;
      if (this.instance && name === "open") {
        if (value === null) this.instance.close();
        else this.instance.open();
      } else if (this.instance && name === "color-scheme") {
        this.instance.setColorScheme(value != null ? value : "light");
      } else {
        this.schedule();
      }
    }
    open() {
      var _a;
      (_a = this.instance) == null ? void 0 : _a.open();
    }
    close() {
      var _a;
      (_a = this.instance) == null ? void 0 : _a.close();
    }
    toggle() {
      var _a;
      (_a = this.instance) == null ? void 0 : _a.toggle();
    }
    restart() {
      var _a;
      (_a = this.instance) == null ? void 0 : _a.restart();
    }
    setProperty(name, value) {
      this.props[name] = value;
      const bot = this.instance;
      if (bot && !this.scheduled && LIVE_PROPERTIES.includes(name)) {
        if (name === "profile") bot.setProfile(this.props.profile);
        else if (name === "theme") bot.setTheme(this.props.theme);
        else if (name === "labels") bot.setLabels(this.headingLabels());
        else bot.setMetadata(this.props.metadata);
        return;
      }
      this.schedule();
    }
    headingLabels() {
      const heading = this.getAttribute("heading");
      const subheading = this.getAttribute("subheading");
      return {
        ...heading !== null ? { title: heading } : {},
        ...subheading !== null ? { subtitle: subheading } : {},
        ...this.props.labels
      };
    }
    /** Batches attribute and property changes made in the same tick into one rebuild. */
    schedule() {
      if (this.scheduled || !this.isConnected) return;
      this.scheduled = true;
      queueMicrotask(() => {
        this.scheduled = false;
        if (this.isConnected) this.build();
      });
    }
    build() {
      var _a, _b;
      (_a = this.instance) == null ? void 0 : _a.destroy();
      this.instance = null;
      const attribute = (name) => {
        var _a2;
        return (_a2 = this.getAttribute(name)) != null ? _a2 : void 0;
      };
      const on = {};
      for (const name of _chunkDPVL3QH6cjs.EVENT_NAMES) {
        on[name] = (payload) => {
          var _a2, _b2;
          (_b2 = (_a2 = this.props.on) == null ? void 0 : _a2[name]) == null ? void 0 : _b2.call(_a2, payload);
          this.dispatchEvent(new CustomEvent(`osb-${name}`, { detail: payload, bubbles: true, composed: true }));
        };
      }
      const environment = attribute("environment");
      const apiKey = attribute("api-key");
      const persist = attribute("persist");
      try {
        this.instance = _chunkDPVL3QH6cjs.createSupportBot.call(void 0, {
          mode: attribute("mode"),
          position: attribute("position"),
          colorScheme: attribute("color-scheme"),
          storageKey: attribute("storage-key"),
          persist: persist === void 0 ? void 0 : persist === "false" ? false : persist,
          open: this.hasAttribute("open"),
          ...this.props,
          workflow: (_b = this.props.workflow) != null ? _b : attribute("workflow-url"),
          api: environment === void 0 && apiKey === void 0 ? this.props.api : { ...environment !== void 0 ? { environment } : {}, ...apiKey !== void 0 ? { key: apiKey } : {}, ...this.props.api },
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
  OneplaySupportBotElement.observedAttributes = ATTRIBUTES;
  for (const name of PROPERTIES) {
    Object.defineProperty(OneplaySupportBotElement.prototype, name, {
      configurable: true,
      enumerable: true,
      get() {
        return this.options[name];
      },
      set(value) {
        this.setProperty(name, value);
      }
    });
  }
  customElements.define(tag, OneplaySupportBotElement);
}
defineSupportBotElement();



exports.ELEMENT_TAG = ELEMENT_TAG; exports.defineSupportBotElement = defineSupportBotElement;
