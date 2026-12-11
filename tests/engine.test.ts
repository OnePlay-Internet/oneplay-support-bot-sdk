import { describe, expect, it } from "vitest";
import { createWorkflowEngine } from "../src";
import { workflow } from "./helpers";

describe("workflow engine", () => {
  it("moves through options and inputs, collecting data", () => {
    const engine = createWorkflowEngine(workflow);
    engine.chooseOption("order");
    engine.submitInput("ORD-1");
    expect(engine.snapshot()).toMatchObject({
      nodeId: "phone",
      canGoBack: true,
      collectedData: { category: "order", orderId: "ORD-1" }
    });
  });

  it("rejects an option that is not on the current node", () => {
    const engine = createWorkflowEngine(workflow);
    expect(() => engine.chooseOption("nope")).toThrow(/Invalid option/);
  });

  it("restores the data of the previous step when going back", () => {
    const engine = createWorkflowEngine(workflow);
    engine.chooseOption("order");
    engine.submitInput("ORD-1");
    expect(engine.goBack()).toBe(true);
    expect(engine.snapshot()).toMatchObject({ nodeId: "orderId", collectedData: { category: "order" } });
    engine.goBack();
    expect(engine.snapshot()).toMatchObject({ nodeId: "start", collectedData: {}, canGoBack: false });
    expect(engine.goBack()).toBe(false);
  });

  it("round-trips through serialize / restore", () => {
    const engine = createWorkflowEngine(workflow);
    engine.chooseOption("order");
    engine.submitInput("ORD-1");
    const saved = JSON.parse(JSON.stringify(engine.serialize()));

    const restored = createWorkflowEngine(workflow);
    expect(restored.restore(saved)).toBe(true);
    expect(restored.snapshot()).toEqual(engine.snapshot());
  });

  it("refuses state that does not belong to the workflow", () => {
    const engine = createWorkflowEngine(workflow);
    expect(engine.restore({ nodeId: "gone", history: [], collectedData: {} })).toBe(false);
    expect(engine.restore({ nodeId: "start", history: [{ nodeId: "gone", data: {} }], collectedData: {} })).toBe(false);
    expect(engine.snapshot().nodeId).toBe("start");
  });
});
