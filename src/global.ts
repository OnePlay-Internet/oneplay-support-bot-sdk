/**
 * Script-tag build. Exposes everything on `window.OneplaySupportBot`, registers
 * `<oneplay-support-bot>` and, when jQuery is on the page, `$.fn.supportBot`.
 *
 *   <script src="support-bot.global.js" data-auto-init data-environment="prod" data-api-key="osb_…"></script>
 */
import { registerJQueryPlugin } from "./jquery";
import type { ApiEnvironment, SupportBotOptions } from "./types";
import { createSupportBot, type SupportBotInstance } from "./ui/widget";

export * from "./index";
export { defineSupportBotElement, ELEMENT_TAG } from "./element";
export { registerJQueryPlugin };

let floatingInstance: SupportBotInstance | null = null;

/** Creates (or replaces) the page-level bot. Without a `container` this is the floating launcher. */
export function init(options: SupportBotOptions = {}): SupportBotInstance {
  floatingInstance?.destroy();
  floatingInstance = createSupportBot(options);
  return floatingInstance;
}

/** The bot created by the last `init()` call, if any. */
export function getInstance(): SupportBotInstance | null {
  return floatingInstance;
}

// Must be read while the script is executing.
const script = typeof document !== "undefined" ? (document.currentScript as HTMLScriptElement | null) : null;
if (script?.hasAttribute("data-auto-init")) {
  const { environment, apiKey, workflowUrl, position, colorScheme, heading, primaryColor } = script.dataset;
  const start = () => {
    try {
      init({
        api: { environment: environment as ApiEnvironment | undefined, key: apiKey },
        workflow: workflowUrl,
        position: position as SupportBotOptions["position"],
        colorScheme: colorScheme as SupportBotOptions["colorScheme"],
        labels: heading ? { title: heading } : undefined,
        theme: primaryColor ? { primary: primaryColor } : undefined
      });
    } catch (error) {
      console.error("[support-bot]", error);
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}
