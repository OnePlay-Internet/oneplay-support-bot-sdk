import * as react from 'react';
import { CSSProperties } from 'react';
import { S as SupportBotOptions, m as EventName, j as EventHandler, a as SupportBotInstance, C as ControllerOptions, h as BotState, L as Labels, o as SupportBotController, n as SubmitResult } from './widget-CVlCc5aW.cjs';
export { d as ActionContext, A as ActionHandler, e as ActionResult, f as ActionResultObject, g as ApiOptions, B as BotMessage, i as BotStatus, E as EVENT_NAMES, k as EventHandlers, l as EventMap, I as InputType, T as Theme, p as TicketPayload, q as TicketResponse, U as UserProfile, V as Validator, r as ValidatorContext, W as Workflow, s as WorkflowAction, t as WorkflowInput, b as WorkflowNode, c as WorkflowOption } from './widget-CVlCc5aW.cjs';

declare const EVENT_PROPS: {
    readonly ready: "onReady";
    readonly open: "onOpen";
    readonly close: "onClose";
    readonly message: "onMessage";
    readonly node: "onNode";
    readonly select: "onSelect";
    readonly input: "onInput";
    readonly action: "onAction";
    readonly ticket: "onTicket";
    readonly error: "onError";
    readonly back: "onBack";
    readonly restart: "onRestart";
    readonly state: "onStateChange";
};
type EventProps = {
    [K in EventName as (typeof EVENT_PROPS)[K]]?: EventHandler<K>;
};
interface SupportBotProps extends Omit<SupportBotOptions, "container" | "on">, EventProps {
    /** Applied to the host `<div>` the widget renders into. */
    className?: string;
    style?: CSSProperties;
}
/**
 * The support bot as a React component.
 *
 * Handlers (`actions`, `validators`, `api`, `on*`, `renderMessage`) are always read
 * from the latest render, so inline functions never reset the conversation. The
 * widget is only rebuilt when the workflow or a layout option actually changes.
 */
declare const SupportBot: react.ForwardRefExoticComponent<SupportBotProps & react.RefAttributes<SupportBotInstance | null>>;
interface UseSupportBotOptions extends Omit<ControllerOptions, "on">, EventProps {
}
interface UseSupportBotResult {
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
/**
 * Headless support bot for building a completely custom UI: you render
 * `state.messages`, `state.node.options` / `state.node.input`, and call the
 * returned functions.
 */
declare function useSupportBot(options?: UseSupportBotOptions): UseSupportBotResult;

export { BotState, ControllerOptions, EventHandler, EventName, Labels, SupportBot, SupportBotInstance, SupportBotOptions, type SupportBotProps, type UseSupportBotOptions, type UseSupportBotResult, useSupportBot };
