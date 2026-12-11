import { beforeEach, describe, expect, it, vi } from "vitest";
import { SupportBotApiError, SupportBotController, WorkflowValidationError, type ActionHandler, type ControllerOptions } from "../src";
import { last, texts, workflow } from "./helpers";

const lookupOrder: ActionHandler = (_action, { collectedData }) => ({
  text: `Order ${collectedData.orderId} found.`,
  next: collectedData.orderId === "LATE" ? "delayed" : "delivered"
});

async function createBot(options: ControllerOptions = {}) {
  const createTicket = vi.fn(async () => ({ ticketId: "T-1" }));
  const bot = new SupportBotController({
    workflow,
    persist: false,
    actions: { lookup_order: lookupOrder },
    api: { createTicket },
    ...options
  });
  await bot.ready;
  return { bot, createTicket };
}

beforeEach(() => sessionStorage.clear());

describe("SupportBotController", () => {
  it("greets with the start node, filling placeholders from the profile", async () => {
    const { bot } = await createBot({ profile: { name: "Asha" } });
    expect(bot.getState()).toMatchObject({ status: "ready", nodeId: "start", canGoBack: false });
    expect(texts(bot.getState().messages)).toEqual(["Hi Asha! How can we help?"]);
  });

  it("fails fast on a workflow that uses an unregistered action", () => {
    expect(() => new SupportBotController({ workflow, persist: false })).toThrow(WorkflowValidationError);
  });

  it("walks a ticket flow and sends collected data, profile and metadata", async () => {
    const onTicket = vi.fn();
    const { bot, createTicket } = await createBot({
      profile: { id: "u1", email: "a@b.co" },
      metadata: { page: "/orders" },
      on: { ticket: onTicket }
    });

    await bot.selectOption("order");
    expect(await bot.submitInput("  ORD-9  ")).toEqual({ ok: true });
    expect(await bot.submitInput("")).toEqual({ ok: true }); // optional phone

    expect(createTicket).toHaveBeenCalledWith({
      template: "order_issue",
      department: "Order Support",
      priority: "High",
      workflowContext: { workflowId: "test", nodeId: "ticket" },
      collectedData: { category: "order", orderId: "ORD-9", phone: "" },
      profile: { id: "u1", email: "a@b.co" },
      metadata: { page: "/orders" }
    });
    expect(onTicket).toHaveBeenCalledWith(expect.objectContaining({ ticketId: "T-1" }));
    expect(bot.getState()).toMatchObject({ status: "ready", nodeId: "ticket", collectedData: { ticketId: "T-1" } });
    expect(texts(bot.getState().messages).slice(-3)).toEqual([
      "Skipped",
      "Creating a ticket for ORD-9.",
      "Your ticket has been created. Ticket ID: T-1"
    ]);
  });

  it("rejects invalid input without moving on", async () => {
    const { bot } = await createBot();
    await bot.selectOption("order");
    expect(await bot.submitInput("")).toEqual({ ok: false, error: "This field is required." });
    expect(await bot.submitInput("a")).toEqual({ ok: false, error: "Order ID must be at least 3 characters." });
    expect(bot.getState().nodeId).toBe("orderId");
    await bot.submitInput("ORD-1");
    expect(await bot.submitInput("abc")).toEqual({ ok: false, error: "Please enter a valid phone number." });
  });

  it("runs custom (async) validators and regex patterns", async () => {
    const bot = new SupportBotController({
      persist: false,
      validators: { notBanned: async (value) => (value === "banned" ? "That one is taken." : null) },
      workflow: {
        startNode: "a",
        nodes: {
          a: { message: "Code?", input: { field: "code", validation: "notBanned", pattern: "^[a-z]+$", patternMessage: "Lowercase only.", next: "b" } },
          b: { message: "Thanks" }
        }
      }
    });
    await bot.ready;
    expect(await bot.submitInput("banned")).toEqual({ ok: false, error: "That one is taken." });
    expect(await bot.submitInput("ABC")).toEqual({ ok: false, error: "Lowercase only." });
    expect(await bot.submitInput("abc")).toEqual({ ok: true });
    expect(bot.getState().nodeId).toBe("b");
  });

  it("lets a custom action branch the workflow", async () => {
    const { bot } = await createBot();
    await bot.selectOption("lookup");
    await bot.submitInput("LATE");
    expect(bot.getState().nodeId).toBe("delayed");
    expect(texts(bot.getState().messages).slice(-3)).toEqual(["Checking…", "Order LATE found.", "It is delayed."]);

    // The action node is skipped when going back.
    bot.back();
    expect(bot.getState().nodeId).toBe("lookupId");
  });

  it("shows options after an action on the same node", async () => {
    const { bot } = await createBot();
    await bot.selectOption("faq");
    expect(texts(bot.getState().messages).slice(-2)).toEqual(["Refunds take 3 to 5 days.", "Anything else?"]);
    await bot.selectOption("home");
    expect(bot.getState().nodeId).toBe("start");
  });

  it("recovers from a failed action with retry", async () => {
    const createTicket = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ ticketId: "T-2" });
    const onError = vi.fn();
    const { bot } = await createBot({ api: { createTicket }, on: { error: onError } });
    await bot.selectOption("order");
    await bot.submitInput("ORD-1");
    await bot.submitInput("");

    expect(bot.getState()).toMatchObject({ status: "error", canRetry: true, canGoBack: true });
    expect(last(bot.getState().messages)).toMatchObject({ kind: "error", text: "Something went wrong. Please try again." });
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ nodeId: "ticket" }));

    await bot.retry();
    expect(bot.getState()).toMatchObject({ status: "ready", canRetry: false });
    expect(last(bot.getState().messages)?.text).toContain("T-2");
  });

  it("ignores the result of an action that was abandoned by restart", async () => {
    let finish!: (value: { ticketId: string }) => void;
    const createTicket = vi.fn(() => new Promise<{ ticketId: string }>((resolve) => (finish = resolve)));
    const { bot } = await createBot({ api: { createTicket } });
    await bot.selectOption("order");
    await bot.submitInput("ORD-1");
    const pending = bot.submitInput("");
    await vi.waitFor(() => expect(bot.getState().status).toBe("busy"));

    bot.restart();
    finish({ ticketId: "T-late" });
    await pending;
    expect(bot.getState()).toMatchObject({ status: "ready", nodeId: "start" });
    expect(texts(bot.getState().messages)).toEqual(["Hi ! How can we help?"]);
  });

  it("persists the conversation and resumes it", async () => {
    const first = await createBot({ persist: "session" });
    await first.bot.selectOption("order");
    await first.bot.submitInput("ORD-1");
    first.bot.destroy();

    const second = await createBot({ persist: "session" });
    expect(second.bot.getState()).toMatchObject({ nodeId: "phone", canGoBack: true, collectedData: { orderId: "ORD-1" } });
    expect(second.bot.getState().messages).toHaveLength(5);

    second.bot.restart();
    second.bot.destroy();
    const third = await createBot({ persist: "session" });
    expect(third.bot.getState().nodeId).toBe("start");
  });

  it("loads a workflow from a URL and can retry when that fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValue({ ok: true, status: 200, json: async () => workflow });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const bot = new SupportBotController({
      workflow: "https://cdn.example.com/flow.json",
      persist: false,
      actions: { lookup_order: lookupOrder },
      api: { fetch: fetchMock as unknown as typeof fetch }
    });
    expect(bot.getState().status).toBe("loading");
    await bot.ready;
    expect(bot.getState()).toMatchObject({ status: "error", canRetry: true, nodeId: null });

    await bot.retry();
    expect(bot.getState()).toMatchObject({ status: "ready", nodeId: "start" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("posts tickets to the configured backend", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 201, json: async () => ({ ticketId: "Z-7" }) }));
    const { bot } = await createBot({
      api: {
        environment: "staging",
        key: "osb_test123",
        headers: async () => ({ "X-Trace": "t" }),
        fetch: fetchMock as unknown as typeof fetch
      }
    });
    await bot.selectOption("order");
    await bot.submitInput("ORD-1");
    await bot.submitInput("");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://rendermix.qa.oneream.com/support-bot-api/api/support/tickets");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-Api-Key": "osb_test123", "X-Trace": "t" }
    });
    expect(JSON.parse(init.body as string)).toMatchObject({ template: "order_issue", collectedData: { orderId: "ORD-1" } });
    expect(last(bot.getState().messages)?.text).toContain("Z-7");
  });

  it("reports the backend's reason when the API key is rejected", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 403,
      json: async () => ({ error: "revoked_key", message: "This API key has been deactivated." })
    }));
    const onError = vi.fn();
    const { bot } = await createBot({ api: { key: "osb_old", fetch: fetchMock as unknown as typeof fetch }, on: { error: onError } });
    await bot.selectOption("order");
    await bot.submitInput("ORD-1");
    await bot.submitInput("");

    const { error } = onError.mock.calls[0][0];
    expect(error).toBeInstanceOf(SupportBotApiError);
    expect(error).toMatchObject({ status: 403, code: "revoked_key" });
    expect(error.message).toContain("This API key has been deactivated.");
    expect(bot.getState()).toMatchObject({ status: "error", canRetry: true });
  });

  it("defaults to the prod API and rejects unknown environments up front", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 201, json: async () => ({ ticketId: "P-1" }) }));
    const { bot } = await createBot({ api: { key: "osb_k", fetch: fetchMock as unknown as typeof fetch } });
    await bot.selectOption("order");
    await bot.submitInput("ORD-1");
    await bot.submitInput("");
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("https://rendermix.oneplay.in/support-bot-api/api/support/tickets");

    expect(() => new SupportBotController({ workflow, persist: false, api: { environment: "dev" as "prod" } })).toThrow(
      /Unknown api.environment 'dev'/
    );
  });
});
