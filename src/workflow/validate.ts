import type { Workflow } from "../types";

export class WorkflowValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid support bot workflow:\n- ${issues.join("\n- ")}`);
    this.name = "WorkflowValidationError";
    this.issues = issues;
  }
}

export interface KnownNames {
  /** Registered action types. When given, unknown `action.type` values are reported. */
  actions?: readonly string[];
  /** Registered validator names. When given, unknown `input.validation` values are reported. */
  validators?: readonly string[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Collects every problem in a workflow definition. Returns an empty array when it is valid. */
export function findWorkflowIssues(workflow: unknown, known: KnownNames = {}): string[] {
  const issues: string[] = [];
  if (!isObject(workflow)) return ["Workflow must be an object."];
  const { startNode, nodes } = workflow;
  if (!isObject(nodes)) return ["Workflow must contain a `nodes` object."];
  if (typeof startNode !== "string" || !startNode) {
    issues.push("Workflow must contain a `startNode`.");
  } else if (!isObject(nodes[startNode])) {
    issues.push(`startNode '${startNode}' does not exist in nodes.`);
  }

  const checkTarget = (where: string, target: unknown) => {
    if (typeof target !== "string" || !target) issues.push(`${where} is missing \`next\`.`);
    else if (!isObject(nodes[target])) issues.push(`${where} points to unknown node '${target}'.`);
  };

  for (const [nodeId, node] of Object.entries(nodes)) {
    const at = `Node '${nodeId}'`;
    if (!isObject(node)) {
      issues.push(`${at} must be an object.`);
      continue;
    }
    if (typeof node.message !== "string") issues.push(`${at} is missing a \`message\`.`);
    if (node.options !== undefined && node.input !== undefined) {
      issues.push(`${at} cannot have both \`options\` and \`input\`.`);
    }

    if (node.options !== undefined) {
      if (!Array.isArray(node.options) || node.options.length === 0) {
        issues.push(`${at} \`options\` must be a non-empty array.`);
      } else {
        const seen = new Set<string>();
        node.options.forEach((option: unknown, index: number) => {
          if (!isObject(option) || typeof option.id !== "string" || !option.id) {
            issues.push(`${at} option #${index + 1} is missing an \`id\`.`);
            return;
          }
          const where = `${at} option '${option.id}'`;
          if (seen.has(option.id)) issues.push(`${where} is defined more than once.`);
          seen.add(option.id);
          if (typeof option.label !== "string" || !option.label) issues.push(`${where} is missing a \`label\`.`);
          if (option.set !== undefined && !isObject(option.set)) issues.push(`${where} \`set\` must be an object.`);
          checkTarget(where, option.next);
        });
      }
    }

    if (node.input !== undefined) {
      const input = node.input;
      if (!isObject(input)) {
        issues.push(`${at} \`input\` must be an object.`);
      } else {
        if (typeof input.field !== "string" || !input.field) issues.push(`${at} input is missing a \`field\`.`);
        checkTarget(`${at} input`, input.next);
        const names = input.validation === undefined ? [] : ([] as unknown[]).concat(input.validation);
        for (const name of names) {
          if (typeof name !== "string") issues.push(`${at} input \`validation\` must be a string or array of strings.`);
          else if (known.validators && !known.validators.includes(name)) {
            issues.push(`${at} uses unknown validator '${name}'. Register it in the \`validators\` option.`);
          }
        }
        if (input.pattern !== undefined) {
          try {
            new RegExp(String(input.pattern));
          } catch {
            issues.push(`${at} input \`pattern\` is not a valid regular expression.`);
          }
        }
      }
    }

    if (node.action !== undefined) {
      const action = node.action;
      if (!isObject(action) || typeof action.type !== "string" || !action.type) {
        issues.push(`${at} action is missing a \`type\`.`);
      } else if (known.actions && !known.actions.includes(action.type)) {
        issues.push(`${at} uses unknown action '${action.type}'. Register it in the \`actions\` option.`);
      }
    }

    if (node.next !== undefined) {
      if (node.action === undefined) issues.push(`${at} has \`next\` but no \`action\`; use options or input to move on.`);
      checkTarget(at, node.next);
    }
  }
  return issues;
}

/** Throws a `WorkflowValidationError` listing every problem found. */
export function validateWorkflow(workflow: unknown, known?: KnownNames): asserts workflow is Workflow {
  const issues = findWorkflowIssues(workflow, known);
  if (issues.length > 0) throw new WorkflowValidationError(issues);
}

/** Identity helper that type-checks and validates a workflow at definition time. */
export function defineWorkflow<T extends Workflow>(workflow: T): T {
  validateWorkflow(workflow);
  return workflow;
}
