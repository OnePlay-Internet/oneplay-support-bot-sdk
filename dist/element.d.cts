import { S as SupportBotOptions, a as SupportBotInstance } from './widget-Bu8-qaas.cjs';

declare const ELEMENT_TAG = "oneplay-support-bot";
declare const PROPERTIES: readonly ["profile", "theme", "labels", "metadata", "workflow", "actions", "validators", "api", "customCss", "renderMessage", "on"];
type ElementProperties = Pick<SupportBotOptions, (typeof PROPERTIES)[number]>;
interface SupportBotElement extends HTMLElement, ElementProperties {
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
declare function defineSupportBotElement(tag?: string): void;

export { ELEMENT_TAG, type SupportBotElement, defineSupportBotElement };
