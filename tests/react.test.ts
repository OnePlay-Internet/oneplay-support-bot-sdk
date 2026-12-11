import { act, createElement, createRef, StrictMode, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SupportBot, useSupportBot, type SupportBotInstance, type SupportBotProps } from "../src/react";
import { texts, workflow } from "./helpers";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let container: HTMLElement;
const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

beforeEach(() => {
  sessionStorage.clear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
});

describe("<SupportBot>", () => {
  it("keeps the conversation across re-renders with inline handlers, and uses the latest ones", async () => {
    const ref = createRef<SupportBotInstance>();
    const tickets: string[] = [];
    const render = (prefix: string, extra: Partial<SupportBotProps> = {}) =>
      act(() =>
        root.render(
          createElement(
            StrictMode,
            null,
            createElement(SupportBot, {
              ref,
              workflow,
              persist: false,
              className: "help",
              theme: { primary: "#111" },
              // New function identities on every render, like inline props in JSX.
              actions: { lookup_order: () => ({ next: "delivered" }) },
              api: { createTicket: async () => ({ ticketId: `${prefix}-1` }) },
              onTicket: ({ ticketId }) => tickets.push(ticketId),
              ...extra
            })
          )
        )
      );

    render("A");
    await flush();
    const first = ref.current!;
    const host = container.querySelector<HTMLElement>(".help")!;
    const widget = () => host.shadowRoot!.querySelector<HTMLElement>(".osb-root")!;
    expect(widget().style.getPropertyValue("--osb-primary")).toBe("#111");

    await act(() => first.controller.selectOption("order"));
    render("B", { theme: { primary: "#222" } });
    await flush();
    expect(ref.current).toBe(first); // not rebuilt
    expect(first.getState().nodeId).toBe("orderId");
    expect(widget().style.getPropertyValue("--osb-primary")).toBe("#222");

    await act(async () => {
      await first.controller.submitInput("ORD-1");
      await first.controller.submitInput("");
    });
    expect(tickets).toEqual(["B-1"]);

    // A different workflow is a structural change and rebuilds the widget.
    render("C", { workflow: { startNode: "a", nodes: { a: { message: "New flow" } } }, actions: undefined });
    await flush();
    expect(ref.current).not.toBe(first);
    expect(widget().querySelector(".osb-message")!.textContent).toBe("New flow");
  });
});

describe("useSupportBot", () => {
  it("exposes state and actions for a custom UI", async () => {
    const onMessage = vi.fn();
    function CustomBot() {
      const [, force] = useState(0);
      const bot = useSupportBot({
        workflow,
        persist: false,
        actions: { lookup_order: () => ({ next: "delayed" }) },
        onMessage
      });
      return createElement(
        "div",
        null,
        createElement("p", { id: "status" }, bot.state.status),
        createElement("ul", null, ...texts(bot.state.messages).map((text, index) => createElement("li", { key: index }, text))),
        ...(bot.state.node?.options ?? []).map((option) =>
          createElement("button", { key: option.id, id: option.id, onClick: () => void bot.selectOption(option.id) }, option.label)
        ),
        createElement("button", { id: "rerender", onClick: () => force((n) => n + 1) }, "re-render")
      );
    }

    act(() => root.render(createElement(CustomBot)));
    await flush();
    expect(container.querySelector("#status")!.textContent).toBe("ready");
    expect(container.querySelectorAll("li")).toHaveLength(1);

    await act(async () => container.querySelector<HTMLButtonElement>("#faq")!.click());
    await flush();
    act(() => container.querySelector<HTMLButtonElement>("#rerender")!.click());
    expect([...container.querySelectorAll("li")].map((li) => li.textContent)).toEqual([
      "Hi ! How can we help?",
      "Refund policy",
      "Refunds take 3 to 5 days.",
      "Anything else?"
    ]);
    expect(container.querySelector("#home")).not.toBeNull();
    expect(onMessage).toHaveBeenCalledTimes(4);
  });
});
