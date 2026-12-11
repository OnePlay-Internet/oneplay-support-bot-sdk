import type { ApiOptions, TicketPayload, TicketResponse, Workflow } from "./types";

export class SupportBotApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "SupportBotApiError";
    this.status = status;
  }
}

function resolveFetch(api: ApiOptions | undefined): typeof fetch {
  const impl = api?.fetch ?? globalThis.fetch;
  if (!impl) throw new Error("No fetch implementation available. Pass `api.fetch`.");
  return impl.bind(globalThis);
}

function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export async function createTicket(api: ApiOptions | undefined, payload: TicketPayload): Promise<TicketResponse> {
  if (api?.createTicket) return api.createTicket(payload);
  const extraHeaders = typeof api?.headers === "function" ? await api.headers() : api?.headers;
  const response = await resolveFetch(api)(joinUrl(api?.baseUrl ?? "", api?.ticketPath ?? "/api/support/tickets"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    credentials: api?.credentials ?? "include",
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new SupportBotApiError(`Unable to create ticket (HTTP ${response.status}).`, response.status);
  return (await response.json()) as TicketResponse;
}

export async function fetchWorkflow(api: ApiOptions | undefined, url: string): Promise<Workflow> {
  const response = await resolveFetch(api)(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new SupportBotApiError(`Unable to load workflow (HTTP ${response.status}).`, response.status);
  return (await response.json()) as Workflow;
}
