import type { Workflow, WorkflowNode, WorkflowOption } from "../types";

type Data = Record<string, unknown>;

interface HistoryEntry {
  nodeId: string;
  /** Collected data as it was before leaving `nodeId`, restored on back. */
  data: Data;
}

export interface EngineState {
  nodeId: string;
  history: HistoryEntry[];
  collectedData: Data;
}

export interface EngineSnapshot {
  nodeId: string;
  node: WorkflowNode;
  canGoBack: boolean;
  collectedData: Data;
}

export type WorkflowEngine = ReturnType<typeof createWorkflowEngine>;

/** Pure state machine over an already validated workflow. No I/O, no DOM. */
export function createWorkflowEngine(workflow: Workflow) {
  let currentNodeId = workflow.startNode;
  let history: HistoryEntry[] = [];
  let collectedData: Data = {};

  const currentNode = () => workflow.nodes[currentNodeId];
  const remember = () => history.push({ nodeId: currentNodeId, data: { ...collectedData } });

  function snapshot(): EngineSnapshot {
    return {
      nodeId: currentNodeId,
      node: currentNode(),
      canGoBack: history.length > 0,
      collectedData: { ...collectedData }
    };
  }

  return {
    snapshot,

    chooseOption(optionId: string): WorkflowOption {
      const option = currentNode().options?.find((item) => item.id === optionId);
      if (!option) throw new Error(`Invalid option '${optionId}' for node '${currentNodeId}'.`);
      remember();
      if (option.set) Object.assign(collectedData, option.set);
      currentNodeId = option.next;
      return option;
    },

    submitInput(value: string): void {
      const input = currentNode().input;
      if (!input) throw new Error(`Node '${currentNodeId}' does not accept input.`);
      remember();
      collectedData[input.field] = value;
      currentNodeId = input.next;
    },

    /** Jump without recording history, so Back skips over the node being left. */
    goTo(nodeId: string): void {
      if (!workflow.nodes[nodeId]) throw new Error(`Unknown node '${nodeId}'.`);
      currentNodeId = nodeId;
    },

    goBack(): boolean {
      const previous = history.pop();
      if (!previous) return false;
      currentNodeId = previous.nodeId;
      collectedData = previous.data;
      return true;
    },

    restart(): void {
      currentNodeId = workflow.startNode;
      history = [];
      collectedData = {};
    },

    setData(data: Data): void {
      Object.assign(collectedData, data);
    },

    serialize(): EngineState {
      return {
        nodeId: currentNodeId,
        history: history.map((entry) => ({ nodeId: entry.nodeId, data: { ...entry.data } })),
        collectedData: { ...collectedData }
      };
    },

    /** Returns false (and leaves the engine untouched) when the state does not fit this workflow. */
    restore(state: Partial<EngineState> | null | undefined): boolean {
      if (!state || typeof state.nodeId !== "string" || !workflow.nodes[state.nodeId]) return false;
      const entries = Array.isArray(state.history) ? state.history : [];
      if (entries.some((entry) => !entry || !workflow.nodes[entry.nodeId])) return false;
      currentNodeId = state.nodeId;
      history = entries.map((entry) => ({ nodeId: entry.nodeId, data: { ...(entry.data ?? {}) } }));
      collectedData = { ...(state.collectedData ?? {}) };
      return true;
    }
  };
}
