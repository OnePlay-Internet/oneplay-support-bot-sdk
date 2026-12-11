import type { ApiEnvironment, ApiOptions, TicketPayload, TicketResponse, Workflow } from "./types";

/** Support backend base URL per environment. */
export const API_BASE_URLS: Readonly<Record<ApiEnvironment, string>> = Object.freeze({
  staging: "https://rendermix.qa.oneream.com/support-bot-api",
  prod: "https://rendermix.oneplay.in/support-bot-api"
});

export const DEFAULT_ENVIRONMENT: ApiEnvironment = "prod";

/** Base URL for `api.environment`. Throws on anything but `staging` or `prod`. */
export function resolveApiBaseUrl(api: Pick<ApiOptions, "environment"> | undefined): string {
  const environment = api?.environment ?? DEFAULT_ENVIRONMENT;
  if (!Object.prototype.hasOwnProperty.call(API_BASE_URLS, environment)) {
    throw new Error(`Unknown api.environment '${String(environment)}'. Use "staging" or "prod".`);
  }
  return API_BASE_URLS[environment];
}

export class SupportBotApiError extends Error {
  readonly status: number;
  /** Error code from the backend, e.g. `unknown_key`, `revoked_key`, `origin_not_allowed`. */
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "SupportBotApiError";
    this.status = status;
    this.code = code;
  }
}

async function readError(response: Response, fallback: string): Promise<SupportBotApiError> {
  let code: string | undefined;
  let message = fallback;
  try {
    const body = (await response.json()) as { error?: unknown; message?: unknown };
    if (typeof body?.error === "string") code = body.error;
    if (typeof body?.message === "string") message = `${fallback} ${body.message}`;
  } catch {
    // Not JSON: keep the generic message.
  }
  return new SupportBotApiError(message, response.status, code);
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
  const response = await resolveFetch(api)(joinUrl(resolveApiBaseUrl(api), api?.ticketPath ?? "/api/support/tickets"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(api?.key ? { "X-Api-Key": api.key } : {}), ...extraHeaders },
    credentials: api?.credentials ?? "include",
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw await readError(response, `Unable to create ticket (HTTP ${response.status}).`);
  return (await response.json()) as TicketResponse;
}

export async function fetchWorkflow(api: ApiOptions | undefined, url: string): Promise<Workflow> {
  const response = await resolveFetch(api)(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new SupportBotApiError(`Unable to load workflow (HTTP ${response.status}).`, response.status);
  return (await response.json()) as Workflow;
}
