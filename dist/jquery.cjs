"use strict";Object.defineProperty(exports, "__esModule", {value: true});


var _chunkAY5WKED7cjs = require('./chunk-AY5WKED7.cjs');

// src/jquery.ts
var DATA_KEY = "oneplaySupportBot";
function registerJQueryPlugin($ = globalThis.jQuery) {
  if (!($ == null ? void 0 : $.fn)) return false;
  if ($.fn.supportBot) return true;
  $.fn.supportBot = function(optionsOrMethod, ...args) {
    if (typeof optionsOrMethod === "string") {
      const method = optionsOrMethod;
      let result;
      this.each(function() {
        const $element = $(this);
        const bot = $element.data(DATA_KEY);
        if (!bot) return;
        if (method === "instance") {
          result = bot;
          return false;
        }
        const fn = bot[method];
        if (typeof fn !== "function") throw new Error(`Unknown supportBot method '${method}'.`);
        const value = fn.apply(bot, args);
        if (method === "destroy") $element.removeData(DATA_KEY);
        if (result === void 0) result = value;
      });
      return result === void 0 ? this : result;
    }
    const options = optionsOrMethod != null ? optionsOrMethod : {};
    return this.each(function() {
      var _a;
      const $element = $(this);
      (_a = $element.data(DATA_KEY)) == null ? void 0 : _a.destroy();
      const on = {};
      for (const name of _chunkAY5WKED7cjs.EVENT_NAMES) {
        on[name] = (payload) => {
          var _a2, _b;
          (_b = (_a2 = options.on) == null ? void 0 : _a2[name]) == null ? void 0 : _b.call(_a2, payload);
          $element.trigger(`supportbot:${name}`, [payload]);
        };
      }
      $element.data(DATA_KEY, _chunkAY5WKED7cjs.createSupportBot.call(void 0, { ...options, container: this, on }));
    });
  };
  $.supportBot = (options) => _chunkAY5WKED7cjs.createSupportBot.call(void 0, options);
  return true;
}
registerJQueryPlugin();


exports.registerJQueryPlugin = registerJQueryPlugin;
