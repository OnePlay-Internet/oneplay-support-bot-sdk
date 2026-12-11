import type { Workflow } from "../src";

/** Small workflow covering options, input, a ticket action and a custom branching action. */
export const workflow: Workflow = {
  id: "test",
  startNode: "start",
  nodes: {
    start: {
      message: "Hi {{profile.name}}! How can we help?",
      options: [
        { id: "order", label: "Order issue", next: "orderId", set: { category: "order" } },
        { id: "faq", label: "Refund policy", next: "faq" },
        { id: "lookup", label: "Track order", next: "lookupId" }
      ]
    },
    orderId: {
      message: "Order ID?",
      input: { field: "orderId", validation: "orderId", next: "phone" }
    },
    phone: {
      message: "Phone (optional)",
      input: { field: "phone", type: "tel", validation: "phone", optional: true, next: "ticket" }
    },
    ticket: {
      message: "Creating a ticket for {{orderId}}.",
      action: { type: "create_ticket", template: "order_issue", department: "Order Support", priority: "High" }
    },
    faq: {
      message: "Refunds take 3 to 5 days.",
      action: { type: "show_answer", answer: "Anything else?" },
      options: [{ id: "home", label: "Main menu", next: "start" }]
    },
    lookupId: {
      message: "Which order?",
      input: { field: "orderId", next: "lookup" }
    },
    lookup: {
      message: "Checking…",
      action: { type: "lookup_order" }
    },
    delivered: { message: "It was delivered.", options: [{ id: "home", label: "Main menu", next: "start" }] },
    delayed: { message: "It is delayed.", options: [{ id: "home", label: "Main menu", next: "start" }] }
  }
};

export const texts = (messages: readonly { text: string }[]) => messages.map((message) => message.text);
export const last = <T>(items: readonly T[]): T | undefined => items[items.length - 1];
