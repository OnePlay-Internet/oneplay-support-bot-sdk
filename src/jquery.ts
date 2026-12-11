import { EVENT_NAMES, type EventHandlers, type SupportBotOptions } from "./types";
import { createSupportBot, type SupportBotInstance } from "./ui/widget";

const DATA_KEY = "oneplaySupportBot";

/* eslint-disable @typescript-eslint/no-explicit-any -- jQuery is duck-typed so it is not a dependency. */
type JQueryStatic = any;
type JQueryCollection = any;

/**
 * Adds `$(el).supportBot(options)` and `$.supportBot(options)`.
 *
 *   $("#help").supportBot({ api: { environment: "prod", key } });   // render into an element
 *   $("#help").supportBot("open");                 // call an instance method
 *   $("#help").supportBot("instance");             // get the instance
 *   $("#help").on("supportbot:ticket", (event, detail) => …);
 *   $.supportBot({ api: { environment: "prod", key } });            // floating launcher
 *
 * Returns false when jQuery is not available.
 */
export function registerJQueryPlugin($: JQueryStatic = (globalThis as any).jQuery): boolean {
  if (!$?.fn) return false;
  if ($.fn.supportBot) return true;

  $.fn.supportBot = function (this: JQueryCollection, optionsOrMethod?: SupportBotOptions | string, ...args: unknown[]) {
    if (typeof optionsOrMethod === "string") {
      const method = optionsOrMethod;
      let result: unknown;
      this.each(function (this: HTMLElement) {
        const $element = $(this);
        const bot = $element.data(DATA_KEY) as Record<string, unknown> | undefined;
        if (!bot) return;
        if (method === "instance") {
          result = bot;
          return false; // First match only, like jQuery getters.
        }
        const fn = bot[method];
        if (typeof fn !== "function") throw new Error(`Unknown supportBot method '${method}'.`);
        const value = fn.apply(bot, args);
        if (method === "destroy") $element.removeData(DATA_KEY);
        if (result === undefined) result = value;
      });
      return result === undefined ? this : result;
    }

    const options = optionsOrMethod ?? {};
    return this.each(function (this: HTMLElement) {
      const $element = $(this);
      ($element.data(DATA_KEY) as SupportBotInstance | undefined)?.destroy();

      const on: EventHandlers = {};
      for (const name of EVENT_NAMES) {
        (on as Record<string, (payload: unknown) => void>)[name] = (payload) => {
          (options.on?.[name] as ((payload: unknown) => void) | undefined)?.(payload);
          $element.trigger(`supportbot:${name}`, [payload]);
        };
      }
      $element.data(DATA_KEY, createSupportBot({ ...options, container: this, on }));
    });
  };

  $.supportBot = (options?: SupportBotOptions): SupportBotInstance => createSupportBot(options);
  return true;
}

registerJQueryPlugin();
