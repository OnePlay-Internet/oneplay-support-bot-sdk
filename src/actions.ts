import type { ActionHandler } from "./types";

export const ACTION_TYPES = {
  SHOW_ANSWER: "show_answer",
  CREATE_TICKET: "create_ticket"
} as const;

export const builtinActions: Record<string, ActionHandler> = {
  [ACTION_TYPES.SHOW_ANSWER]: (action, context) => ({
    text: context.format(typeof action.answer === "string" ? action.answer : context.labels.defaultAnswer)
  }),

  [ACTION_TYPES.CREATE_TICKET]: async (action, context) => {
    const { type: _type, ...fields } = action;
    const response = await context.createTicket(fields);
    return {
      text: context.format(context.labels.ticketCreated, { ticketId: response.ticketId }),
      data: { ticketId: response.ticketId }
    };
  }
};
