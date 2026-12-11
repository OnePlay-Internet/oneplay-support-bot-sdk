import type { BotMessage } from "./types";
import type { EngineState } from "./workflow/engine";

const VERSION = 1;

export interface PersistedConversation {
  engine: EngineState;
  messages: BotMessage[];
  /** The conversation was saved while the current node's action was failing. */
  failed: boolean;
}

export interface ConversationStore {
  load(): PersistedConversation | null;
  save(conversation: PersistedConversation): void;
  clear(): void;
}

function getStorage(kind: "session" | "local"): Storage | null {
  try {
    return kind === "local" ? globalThis.localStorage : globalThis.sessionStorage;
  } catch {
    return null; // Storage can throw when cookies are blocked, or not exist at all (SSR).
  }
}

export function createConversationStore(kind: "session" | "local" | false, key: string): ConversationStore {
  const storage = kind ? getStorage(kind) : null;
  if (!storage) return { load: () => null, save: () => {}, clear: () => {} };
  return {
    load() {
      try {
        const parsed = JSON.parse(storage.getItem(key) ?? "null");
        if (parsed?.v !== VERSION || !Array.isArray(parsed.messages) || !parsed.engine) return null;
        return parsed as PersistedConversation;
      } catch {
        return null;
      }
    },
    save(conversation) {
      try {
        storage.setItem(key, JSON.stringify({ v: VERSION, ...conversation }));
      } catch {
        // Quota exceeded or storage disabled: the conversation just won't survive a reload.
      }
    },
    clear() {
      try {
        storage.removeItem(key);
      } catch {
        // ignore
      }
    }
  };
}
