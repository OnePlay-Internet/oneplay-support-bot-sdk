import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSupportBot, type SupportBotInstance, type SupportBotOptions } from "../src";
import { ELEMENT_TAG, type SupportBotElement } from "../src/element";
import { registerJQueryPlugin } from "../src/jquery";
import { last, workflow } from "./helpers";

let bot: SupportBotInstance | null = null;

async function mount(options: SupportBotOptions = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  bot = createSupportBot({
    workflow,
    persist: false,
    container,
    actions: { lookup_order: () => ({ next: "delivered" }) },
    api: { createTicket: async () => ({ ticketId: "T-1" }) },
    ...options
  });
  await bot.ready;
  return { bot, root: bot.element.shadowRoot!.querySelector<HTMLElement>(".osb-root")! };
}

const $ = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string) => root.querySelector<T>(selector)!;
const optionLabels = (root: ParentNode) => [...root.querySelectorAll(".osb-option")].map((node) => node.textContent);
const bubbles = (root: ParentNode) => [...root.querySelectorAll(".osb-message:not([data-typing])")].map((node) => node.textContent);
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  bot?.destroy();
  bot = null;
  document.body.replaceChildren();
  document.head.querySelectorAll("style").forEach((style) => style.remove());
});

describe("widget", () => {
  it("renders inline inside a shadow root with the first node", async () => {
    const { root } = await mount({ labels: { title: "Help desk" } });
    expect(root.dataset.mode).toBe("inline");
    expect($(root, ".osb-title").textContent).toBe("Help desk");
    expect(bubbles(root)).toEqual(["Hi ! How can we help?"]);
    expect(optionLabels(root)).toEqual(["Order issue", "Refund policy", "Track order"]);
    expect($(root, ".osb-form").hidden).toBe(true);
    expect($<HTMLButtonElement>(root, '[data-action="back"]').disabled).toBe(true);
  });

  it("drives a full ticket flow from clicks and typing", async () => {
    const { root } = await mount({ profile: { phone: "+91 98765 43210" } });
    $(root, '[data-option-id="order"]').click();
    await flush();

    const field = () => $<HTMLInputElement>(root, ".osb-input");
    const form = $<HTMLFormElement>(root, ".osb-form");
    expect(form.hidden).toBe(false);
    expect(root.getRootNode()).toHaveProperty("activeElement", null); // no focus stealing before the user engages
    root.dispatchEvent(new Event("pointerdown"));

    field().value = "x";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    expect($(root, ".osb-error").textContent).toBe("Order ID must be at least 3 characters.");
    expect(field().getAttribute("aria-invalid")).toBe("true");

    field().value = "ORD-22";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    expect(field().type).toBe("tel");
    expect((root.getRootNode() as ShadowRoot).activeElement).toBe(field()); // focus follows the conversation
    expect(field().value).toBe("+91 98765 43210"); // pre-filled from the profile

    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
    expect(bubbles(root).slice(-2)).toEqual(["Creating a ticket for ORD-22.", "Your ticket has been created. Ticket ID: T-1"]);
    expect(form.hidden).toBe(true);

    $(root, '[data-action="restart"]').click();
    await flush();
    expect(bubbles(root)).toHaveLength(1);
    expect(optionLabels(root)).toHaveLength(3);
  });

  it("offers retry when an action fails", async () => {
    const createTicket = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ ticketId: "T-9" });
    const { root, bot } = await mount({ api: { createTicket } });
    await bot.controller.selectOption("order");
    await bot.controller.submitInput("ORD-1");
    await bot.controller.submitInput("");

    expect($(root, '.osb-message[data-kind="error"]').textContent).toBe("Something went wrong. Please try again.");
    $(root, '[data-action="retry"]').click();
    await flush();
    expect(last(bubbles(root))).toContain("T-9");
    expect(root.querySelector('[data-action="retry"]')).toBeNull();
  });

  it("applies theme tokens, colour scheme, custom CSS and custom message rendering", async () => {
    const { root, bot } = await mount({
      theme: { primary: "#e91e63", botBubbleText: "#111", "--osb-radius": "4px" },
      colorScheme: "dark",
      customCss: ".osb-title { letter-spacing: 1px; }",
      renderMessage: (message) => (message.sender === "bot" ? `🤖 ${message.text}` : null)
    });
    expect(root.style.getPropertyValue("--osb-primary")).toBe("#e91e63");
    expect(root.style.getPropertyValue("--osb-bot-bubble-text")).toBe("#111");
    expect(root.style.getPropertyValue("--osb-radius")).toBe("4px");
    expect(root.dataset.scheme).toBe("dark");
    expect(last([...bot.element.shadowRoot!.querySelectorAll("style")])?.textContent).toContain("letter-spacing");
    expect(bubbles(root)[0]).toBe("🤖 Hi ! How can we help?");

    bot.setTheme({ primary: "#000" });
    expect(root.style.getPropertyValue("--osb-primary")).toBe("#000");
    expect(root.style.getPropertyValue("--osb-radius")).toBe("");
    bot.setLabels({ back: "Zurück" });
    expect($(root, '[data-action="back"]').textContent).toBe("Zurück");
  });

  it("opens and closes in floating mode and cleans up after itself", async () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    bot = createSupportBot({ workflow: { startNode: "a", nodes: { a: { message: "Hi" } } }, persist: false, on: { open: onOpen, close: onClose } });
    await bot.ready;
    const host = bot.element;
    const root = $(host.shadowRoot!, ".osb-root");
    expect(host.parentElement).toBe(document.body);
    expect(root.dataset.mode).toBe("floating");
    expect(root.hasAttribute("data-open")).toBe(false);

    $(root, ".osb-launcher").click();
    expect(bot.isOpen()).toBe(true);
    expect(root.hasAttribute("data-open")).toBe(true);
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(bot.isOpen()).toBe(false);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    bot.destroy();
    expect(host.isConnected).toBe(false);
  });

  it("can render without shadow DOM", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    bot = createSupportBot({ workflow, persist: false, container, shadow: false, actions: { lookup_order: () => {} } });
    await bot.ready;
    expect(container.shadowRoot).toBeNull();
    expect(container.querySelector(".osb-root")).not.toBeNull();
    expect(document.head.querySelector("style[data-oneplay-support-bot-styles]")).not.toBeNull();
    bot.destroy();
    expect(container.querySelector(".osb-root")).toBeNull();
  });

  it("leaves the page untouched when the workflow is invalid", () => {
    expect(() => createSupportBot({ workflow: { startNode: "x", nodes: {} } })).toThrow(/startNode 'x'/);
    expect(document.body.childElementCount).toBe(0);
  });
});

describe("<oneplay-support-bot>", () => {
  it("builds from attributes and properties and re-dispatches events", async () => {
    const element = document.createElement(ELEMENT_TAG) as SupportBotElement;
    element.setAttribute("heading", "Need help?");
    element.setAttribute("persist", "false");
    element.setAttribute("api-key", "osb_from_attribute");
    element.setAttribute("environment", "staging");
    element.workflow = workflow;
    element.actions = { lookup_order: () => ({ next: "delivered" }) };
    element.api = { createTicket: async () => ({ ticketId: "T-5" }) };
    const onTicket = vi.fn();
    element.addEventListener("osb-ticket", (event) => onTicket((event as CustomEvent).detail.ticketId));
    document.body.appendChild(element);
    await flush();

    const root = $(element.shadowRoot!, ".osb-root");
    expect($(root, ".osb-title").textContent).toBe("Need help?");
    expect(element.bot!.controller["options"].api).toMatchObject({ key: "osb_from_attribute", environment: "staging" });
    const first = element.bot;
    expect(first).not.toBeNull();

    element.theme = { primary: "#0a0" }; // live update, no rebuild
    expect(element.bot).toBe(first);
    expect(root.style.getPropertyValue("--osb-primary")).toBe("#0a0");

    await first!.controller.selectOption("order");
    await first!.controller.submitInput("ORD-1");
    await first!.controller.submitInput("");
    expect(onTicket).toHaveBeenCalledWith("T-5");

    element.remove();
    expect(element.bot).toBeNull();
  });
});

describe("jQuery plugin", () => {
  it("creates, drives and destroys a bot through $.fn.supportBot", async () => {
    // Just enough jQuery for the plugin: each / data / removeData / trigger.
    const store = new WeakMap<Element, Record<string, unknown>>();
    const triggered: string[] = [];
    const jq: any = (node: HTMLElement) => ({
      each(fn: (this: HTMLElement) => unknown) {
        fn.call(node);
        return this;
      },
      data(key: string, value?: unknown) {
        const data = store.get(node) ?? {};
        if (value === undefined) return data[key];
        store.set(node, { ...data, [key]: value });
      },
      removeData: () => store.delete(node),
      trigger: (name: string) => triggered.push(name),
      supportBot: jq.fn.supportBot
    });
    jq.fn = {};
    expect(registerJQueryPlugin(jq)).toBe(true);

    const container = document.body.appendChild(document.createElement("div"));
    const $container = jq(container);
    $container.supportBot({ workflow: { startNode: "a", nodes: { a: { message: "Hi" } } }, persist: false });
    const instance = $container.supportBot("instance") as SupportBotInstance;
    await instance.ready;

    expect(container.shadowRoot!.querySelector(".osb-message")!.textContent).toBe("Hi");
    expect(triggered).toContain("supportbot:ready");
    expect($container.supportBot("restart")).toBe($container);
    $container.supportBot("destroy");
    expect($container.supportBot("instance")).toBe($container);
    expect(container.shadowRoot!.childElementCount).toBe(0);
  });
});
