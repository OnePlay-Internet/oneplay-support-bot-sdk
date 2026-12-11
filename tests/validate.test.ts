import { describe, expect, it } from "vitest";
import { defaultWorkflow, defineWorkflow, findWorkflowIssues, validateWorkflow, WorkflowValidationError } from "../src";
import { workflow } from "./helpers";

describe("workflow validation", () => {
  it("accepts the built-in workflow with only built-in actions and validators", () => {
    expect(findWorkflowIssues(defaultWorkflow, { actions: ["show_answer", "create_ticket"], validators: ["email", "phone", "orderId"] })).toEqual([]);
  });

  it("returns the workflow from defineWorkflow", () => {
    expect(defineWorkflow(workflow)).toBe(workflow);
  });

  it("reports every problem at once", () => {
    const issues = findWorkflowIssues(
      {
        startNode: "missing",
        nodes: {
          a: {
            message: "A",
            options: [
              { id: "x", label: "X", next: "nowhere" },
              { id: "x", label: "", next: "a" }
            ]
          },
          b: { input: { field: "", next: "a", validation: "zip", pattern: "(" } },
          c: { message: "C", action: { type: "send_sms" }, next: "void" },
          d: { message: "D", options: [{ id: "y", label: "Y", next: "a" }], input: { field: "f", next: "a" } }
        }
      },
      { actions: ["show_answer"], validators: ["email"] }
    );
    expect(issues).toEqual(
      expect.arrayContaining([
        "startNode 'missing' does not exist in nodes.",
        "Node 'a' option 'x' points to unknown node 'nowhere'.",
        "Node 'a' option 'x' is defined more than once.",
        "Node 'a' option 'x' is missing a `label`.",
        "Node 'b' is missing a `message`.",
        "Node 'b' input is missing a `field`.",
        "Node 'b' uses unknown validator 'zip'. Register it in the `validators` option.",
        "Node 'b' input `pattern` is not a valid regular expression.",
        "Node 'c' uses unknown action 'send_sms'. Register it in the `actions` option.",
        "Node 'c' points to unknown node 'void'.",
        "Node 'd' cannot have both `options` and `input`."
      ])
    );
  });

  it("throws a WorkflowValidationError carrying the issues", () => {
    try {
      validateWorkflow({ startNode: "a", nodes: {} });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(WorkflowValidationError);
      expect((error as WorkflowValidationError).issues).toHaveLength(1);
    }
  });
});
