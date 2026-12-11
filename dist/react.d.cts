import * as react from 'react';
import { CSSProperties } from 'react';
import { S as SupportBotOptions, n as EventName, k as EventHandler, a as SupportBotInstance, C as ControllerOptions, i as BotState, L as Labels, p as SupportBotController, o as SubmitResult } from './widget-Bu8-qaas.cjs';
export { e as ActionContext, A as ActionHandler, f as ActionResult, g as ActionResultObject, d as ApiEnvironment, h as ApiOptions, B as BotMessage, j as BotStatus, E as EVENT_NAMES, l as EventHandlers, m as EventMap, I as InputType, T as Theme, q as TicketPayload, r as TicketResponse, U as UserProfile, V as Validator, s as ValidatorContext, W as Workflow, t as WorkflowAction, u as WorkflowInput, b as WorkflowNode, c as WorkflowOption } from './widget-Bu8-qaas.cjs';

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
