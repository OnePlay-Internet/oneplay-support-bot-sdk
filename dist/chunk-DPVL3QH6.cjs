"use strict";Object.defineProperty(exports, "__esModule", {value: true});// src/actions.ts
var ACTION_TYPES = {
  SHOW_ANSWER: "show_answer",
  CREATE_TICKET: "create_ticket"
};
var builtinActions = {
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

// src/api.ts
var API_BASE_URLS = Object.freeze({
  staging: "https://rendermix.qa.oneream.com/support-bot-api",
  prod: "https://rendermix.oneplay.in/support-bot-api"
});
var DEFAULT_ENVIRONMENT = "prod";
function resolveApiBaseUrl(api) {
  var _a;
  const environment = (_a = api == null ? void 0 : api.environment) != null ? _a : DEFAULT_ENVIRONMENT;
  if (!Object.prototype.hasOwnProperty.call(API_BASE_URLS, environment)) {
    throw new Error(`Unknown api.environment '${String(environment)}'. Use "staging" or "prod".`);
  }
  return API_BASE_URLS[environment];
}
var SupportBotApiError = class extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "SupportBotApiError";
    this.status = status;
    this.code = code;
  }
};
async function readError(response, fallback) {
  let code;
  let message = fallback;
  try {
    const body = await response.json();
    if (typeof (body == null ? void 0 : body.error) === "string") code = body.error;
    if (typeof (body == null ? void 0 : body.message) === "string") message = `${fallback} ${body.message}`;
  } catch (e) {
  }
  return new SupportBotApiError(message, response.status, code);
}
function resolveFetch(api) {
  var _a;
  const impl = (_a = api == null ? void 0 : api.fetch) != null ? _a : globalThis.fetch;
  if (!impl) throw new Error("No fetch implementation available. Pass `api.fetch`.");
  return impl.bind(globalThis);
}
function joinUrl(base, path) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}
async function createTicket(api, payload) {
  var _a, _b;
  if (api == null ? void 0 : api.createTicket) return api.createTicket(payload);
  const extraHeaders = typeof (api == null ? void 0 : api.headers) === "function" ? await api.headers() : api == null ? void 0 : api.headers;
  const response = await resolveFetch(api)(joinUrl(resolveApiBaseUrl(api), (_a = api == null ? void 0 : api.ticketPath) != null ? _a : "/api/support/tickets"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(api == null ? void 0 : api.key) ? { "X-Api-Key": api.key } : {}, ...extraHeaders },
    credentials: (_b = api == null ? void 0 : api.credentials) != null ? _b : "include",
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw await readError(response, `Unable to create ticket (HTTP ${response.status}).`);
  return await response.json();
}
async function fetchWorkflow(api, url) {
  const response = await resolveFetch(api)(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new SupportBotApiError(`Unable to load workflow (HTTP ${response.status}).`, response.status);
  return await response.json();
}

// src/labels.ts
var defaultLabels = {
  title: "Support",
  subtitle: "",
  send: "Send",
  back: "Back",
  restart: "Restart",
  retry: "Try again",
  open: "Open support chat",
  close: "Close support chat",
  inputPlaceholder: "Type here...",
  skipped: "Skipped",
  typing: "Working on it\u2026",
  ticketCreated: "Your ticket has been created. Ticket ID: {{ticketId}}",
  defaultAnswer: "Our support team will help you shortly.",
  actionError: "Something went wrong. Please try again.",
  workflowLoadError: "Support is unavailable right now. Please try again.",
  required: "This field is required.",
  invalidEmail: "Please enter a valid email address.",
  invalidPhone: "Please enter a valid phone number.",
  invalidOrderId: "Order ID must be at least 3 characters.",
  invalidPattern: "Please enter a valid value."
};

// src/template.ts
function lookup(scope, path) {
  let value = scope;
  for (const key of path.split(".")) {
    if (typeof value !== "object" || value === null) return void 0;
    value = value[key];
  }
  return value;
}
function formatTemplate(template, scope) {
  return template.replace(/\{\{\s*([\w$.-]+)\s*\}\}/g, (_match, path) => {
    const value = lookup(scope, path);
    return value === void 0 || value === null ? "" : String(value);
  });
}

// src/types.ts
var EVENT_NAMES = [
  "ready",
  "open",
  "close",
  "message",
  "node",
  "select",
  "input",
  "action",
  "ticket",
  "error",
  "back",
  "restart",
  "state"
];

// src/validators.ts
var builtinValidators = {
  email: (value, { labels }) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : labels.invalidEmail,
  phone: (value, { labels }) => /^\+?[\d\s\-()]{7,15}$/.test(value) ? null : labels.invalidPhone,
  orderId: (value, { labels }) => value.trim().length >= 3 ? null : labels.invalidOrderId
};

// src/workflow/engine.ts
function createWorkflowEngine(workflow) {
  let currentNodeId = workflow.startNode;
  let history = [];
  let collectedData = {};
  const currentNode = () => workflow.nodes[currentNodeId];
  const remember = () => history.push({ nodeId: currentNodeId, data: { ...collectedData } });
  function snapshot() {
    return {
      nodeId: currentNodeId,
      node: currentNode(),
      canGoBack: history.length > 0,
      collectedData: { ...collectedData }
    };
  }
  return {
    snapshot,
    chooseOption(optionId) {
      var _a;
      const option = (_a = currentNode().options) == null ? void 0 : _a.find((item) => item.id === optionId);
      if (!option) throw new Error(`Invalid option '${optionId}' for node '${currentNodeId}'.`);
      remember();
      if (option.set) Object.assign(collectedData, option.set);
      currentNodeId = option.next;
      return option;
    },
    submitInput(value) {
      const input = currentNode().input;
      if (!input) throw new Error(`Node '${currentNodeId}' does not accept input.`);
      remember();
      collectedData[input.field] = value;
      currentNodeId = input.next;
    },
    /** Jump without recording history, so Back skips over the node being left. */
    goTo(nodeId) {
      if (!workflow.nodes[nodeId]) throw new Error(`Unknown node '${nodeId}'.`);
      currentNodeId = nodeId;
    },
    goBack() {
      const previous = history.pop();
      if (!previous) return false;
      currentNodeId = previous.nodeId;
      collectedData = previous.data;
      return true;
    },
    restart() {
      currentNodeId = workflow.startNode;
      history = [];
      collectedData = {};
    },
    setData(data) {
      Object.assign(collectedData, data);
    },
    serialize() {
      return {
        nodeId: currentNodeId,
        history: history.map((entry) => ({ nodeId: entry.nodeId, data: { ...entry.data } })),
        collectedData: { ...collectedData }
      };
    },
    /** Returns false (and leaves the engine untouched) when the state does not fit this workflow. */
    restore(state) {
      var _a;
      if (!state || typeof state.nodeId !== "string" || !workflow.nodes[state.nodeId]) return false;
      const entries = Array.isArray(state.history) ? state.history : [];
      if (entries.some((entry) => !entry || !workflow.nodes[entry.nodeId])) return false;
      currentNodeId = state.nodeId;
      history = entries.map((entry) => {
        var _a2;
        return { nodeId: entry.nodeId, data: { ...(_a2 = entry.data) != null ? _a2 : {} } };
      });
      collectedData = { ...(_a = state.collectedData) != null ? _a : {} };
      return true;
    }
  };
}

// src/workflow/validate.ts
var WorkflowValidationError = class extends Error {
  constructor(issues) {
    super(`Invalid support bot workflow:
- ${issues.join("\n- ")}`);
    this.name = "WorkflowValidationError";
    this.issues = issues;
  }
};
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function findWorkflowIssues(workflow, known = {}) {
  const issues = [];
  if (!isObject(workflow)) return ["Workflow must be an object."];
  const { startNode, nodes } = workflow;
  if (!isObject(nodes)) return ["Workflow must contain a `nodes` object."];
  if (typeof startNode !== "string" || !startNode) {
    issues.push("Workflow must contain a `startNode`.");
  } else if (!isObject(nodes[startNode])) {
    issues.push(`startNode '${startNode}' does not exist in nodes.`);
  }
  const checkTarget = (where, target) => {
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
    if (node.options !== void 0 && node.input !== void 0) {
      issues.push(`${at} cannot have both \`options\` and \`input\`.`);
    }
    if (node.options !== void 0) {
      if (!Array.isArray(node.options) || node.options.length === 0) {
        issues.push(`${at} \`options\` must be a non-empty array.`);
      } else {
        const seen = /* @__PURE__ */ new Set();
        node.options.forEach((option, index) => {
          if (!isObject(option) || typeof option.id !== "string" || !option.id) {
            issues.push(`${at} option #${index + 1} is missing an \`id\`.`);
            return;
          }
          const where = `${at} option '${option.id}'`;
          if (seen.has(option.id)) issues.push(`${where} is defined more than once.`);
          seen.add(option.id);
          if (typeof option.label !== "string" || !option.label) issues.push(`${where} is missing a \`label\`.`);
          if (option.set !== void 0 && !isObject(option.set)) issues.push(`${where} \`set\` must be an object.`);
          checkTarget(where, option.next);
        });
      }
    }
    if (node.input !== void 0) {
      const input = node.input;
      if (!isObject(input)) {
        issues.push(`${at} \`input\` must be an object.`);
      } else {
        if (typeof input.field !== "string" || !input.field) issues.push(`${at} input is missing a \`field\`.`);
        checkTarget(`${at} input`, input.next);
        const names = input.validation === void 0 ? [] : [].concat(input.validation);
        for (const name of names) {
          if (typeof name !== "string") issues.push(`${at} input \`validation\` must be a string or array of strings.`);
          else if (known.validators && !known.validators.includes(name)) {
            issues.push(`${at} uses unknown validator '${name}'. Register it in the \`validators\` option.`);
          }
        }
        if (input.pattern !== void 0) {
          try {
            new RegExp(String(input.pattern));
          } catch (e2) {
            issues.push(`${at} input \`pattern\` is not a valid regular expression.`);
          }
        }
      }
    }
    if (node.action !== void 0) {
      const action = node.action;
      if (!isObject(action) || typeof action.type !== "string" || !action.type) {
        issues.push(`${at} action is missing a \`type\`.`);
      } else if (known.actions && !known.actions.includes(action.type)) {
        issues.push(`${at} uses unknown action '${action.type}'. Register it in the \`actions\` option.`);
      }
    }
    if (node.next !== void 0) {
      if (node.action === void 0) issues.push(`${at} has \`next\` but no \`action\`; use options or input to move on.`);
      checkTarget(at, node.next);
    }
  }
  return issues;
}
function validateWorkflow(workflow, known) {
  const issues = findWorkflowIssues(workflow, known);
  if (issues.length > 0) throw new WorkflowValidationError(issues);
}
function defineWorkflow(workflow) {
  validateWorkflow(workflow);
  return workflow;
}

// src/emitter.ts
var Emitter = class {
  constructor() {
    this.handlers = /* @__PURE__ */ new Map();
  }
  on(event, handler) {
    let set = this.handlers.get(event);
    if (!set) this.handlers.set(event, set = /* @__PURE__ */ new Set());
    set.add(handler);
    return () => {
      set.delete(handler);
    };
  }
  emit(event, payload) {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of [...set]) {
      try {
        handler(payload);
      } catch (error) {
        console.error(`[support-bot] '${event}' handler threw:`, error);
      }
    }
  }
  clear() {
    this.handlers.clear();
  }
};

// src/store.ts
var VERSION = 1;
function getStorage(kind) {
  try {
    return kind === "local" ? globalThis.localStorage : globalThis.sessionStorage;
  } catch (e3) {
    return null;
  }
}
function createConversationStore(kind, key) {
  const storage = kind ? getStorage(kind) : null;
  if (!storage) return { load: () => null, save: () => {
  }, clear: () => {
  } };
  return {
    load() {
      var _a;
      try {
        const parsed = JSON.parse((_a = storage.getItem(key)) != null ? _a : "null");
        if ((parsed == null ? void 0 : parsed.v) !== VERSION || !Array.isArray(parsed.messages) || !parsed.engine) return null;
        return parsed;
      } catch (e4) {
        return null;
      }
    },
    save(conversation) {
      try {
        storage.setItem(key, JSON.stringify({ v: VERSION, ...conversation }));
      } catch (e5) {
      }
    },
    clear() {
      try {
        storage.removeItem(key);
      } catch (e6) {
      }
    }
  };
}

// src/workflow/default-workflow.json
var default_workflow_default = {
  id: "oneplay-support",
  startNode: "topLevel",
  nodes: {
    topLevel: {
      message: "Hi! What issue do you need help with today?",
      options: [
        { id: "store_issue", label: "Store issue", next: "storeIssueMenu" },
        { id: "order_issue", label: "Order issue", next: "orderIssueMenu" },
        { id: "payment_issue", label: "Payment issue", next: "paymentIssueMenu" },
        { id: "delivery_issue", label: "Delivery issue", next: "deliveryIssueMenu" },
        { id: "account_issue", label: "Account issue", next: "accountIssueMenu" }
      ]
    },
    storeIssueMenu: {
      message: "Select the type of store issue:",
      options: [
        { id: "missing_items", label: "Items missing from the order", next: "storeMissing_orderId" },
        { id: "wrong_items", label: "Wrong items were delivered", next: "storeWrong_orderId" }
      ]
    },
    storeMissing_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "storeMissing_email" }
    },
    storeMissing_email: {
      message: "Please enter your email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "storeMissing_details" }
    },
    storeMissing_details: {
      message: "Which items are missing? Please describe briefly:",
      input: { field: "issueDetails", type: "textarea", placeholder: "e.g., 2x Burger, 1x Fries were missing", next: "storeMissingItems" }
    },
    storeMissingItems: {
      message: "Got it. We are creating a ticket for the missing items now.",
      action: { type: "create_ticket", template: "missing_items", department: "Store Support", priority: "High" }
    },
    storeWrong_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "storeWrong_email" }
    },
    storeWrong_email: {
      message: "Please enter your email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "storeWrong_details" }
    },
    storeWrong_details: {
      message: "What wrong items did you receive? Please describe briefly:",
      input: { field: "issueDetails", type: "textarea", placeholder: "e.g., Received Veg Burger instead of Chicken Burger", next: "storeWrongItems" }
    },
    storeWrongItems: {
      message: "Got it. We are creating a ticket for the wrong items now.",
      action: { type: "create_ticket", template: "wrong_items", department: "Store Support", priority: "High" }
    },
    orderIssueMenu: {
      message: "Select the order issue:",
      options: [
        { id: "order_not_received", label: "Order was not received", next: "orderNotReceived_orderId" },
        { id: "order_cancelled", label: "Order was cancelled unexpectedly", next: "orderCancelled_orderId" }
      ]
    },
    orderNotReceived_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "orderNotReceived_email" }
    },
    orderNotReceived_email: {
      message: "Please enter your email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "orderNotReceived_phone" }
    },
    orderNotReceived_phone: {
      message: "Please enter your phone number (optional, press Send to skip):",
      input: { field: "phone", type: "tel", placeholder: "e.g., +91 98765 43210", validation: "phone", optional: true, next: "orderNotReceived" }
    },
    orderNotReceived: {
      message: "Thank you. A ticket is being created for your order.",
      action: { type: "create_ticket", template: "order_not_received", department: "Order Support", priority: "High" }
    },
    orderCancelled_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "orderCancelled_email" }
    },
    orderCancelled_email: {
      message: "Please enter your email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "orderCancelled" }
    },
    orderCancelled: {
      message: "We are raising a ticket for the unexpected cancellation.",
      action: { type: "create_ticket", template: "order_cancelled", department: "Order Support", priority: "High" }
    },
    paymentIssueMenu: {
      message: "Select the payment issue:",
      options: [
        { id: "refund_delay", label: "Refund delay", next: "paymentRefund_orderId" },
        { id: "double_charged", label: "Charged twice / extra amount", next: "paymentDouble_orderId" }
      ]
    },
    paymentRefund_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "paymentRefund_email" }
    },
    paymentRefund_email: {
      message: "Please enter your email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "paymentRefundDelay" }
    },
    paymentRefundDelay: {
      message: "Refunds are usually completed within 3 to 5 business days.",
      action: { type: "show_answer", answer: "If it has been more than 5 business days, please raise a payment ticket from this menu." }
    },
    paymentDouble_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "paymentDouble_email" }
    },
    paymentDouble_email: {
      message: "Please enter your email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "paymentDouble_details" }
    },
    paymentDouble_details: {
      message: "Please describe the payment issue (amount, date, etc.):",
      input: { field: "issueDetails", type: "textarea", placeholder: "e.g., Charged \u20B9500 twice on 10th April", next: "paymentDoubleCharged" }
    },
    paymentDoubleCharged: {
      message: "We are raising a payment support ticket for you.",
      action: { type: "create_ticket", template: "double_charged", department: "Payment Support", priority: "High" }
    },
    deliveryIssueMenu: {
      message: "Select the delivery issue:",
      options: [
        { id: "late_delivery", label: "Delivery is late", next: "deliveryLate_orderId" },
        { id: "wrong_address", label: "Delivered to wrong address", next: "deliveryWrongAddr_orderId" }
      ]
    },
    deliveryLate_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "deliveryLate" }
    },
    deliveryLate: {
      message: "The delay has been noted.",
      action: { type: "show_answer", answer: "Please wait another 10 minutes. If it is still late, you can raise a support ticket from here." }
    },
    deliveryWrongAddr_orderId: {
      message: "Please enter your Order ID:",
      input: { field: "orderId", type: "text", placeholder: "e.g., ORD-12345", validation: "orderId", next: "deliveryWrongAddr_email" }
    },
    deliveryWrongAddr_email: {
      message: "Please enter your email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "deliveryWrongAddr_details" }
    },
    deliveryWrongAddr_details: {
      message: "Please describe the address issue:",
      input: { field: "issueDetails", type: "textarea", placeholder: "e.g., Delivered to flat 302 instead of flat 202", next: "deliveryWrongAddress" }
    },
    deliveryWrongAddress: {
      message: "We are raising a ticket for the wrong delivery address.",
      action: { type: "create_ticket", template: "wrong_address_delivery", department: "Delivery Support", priority: "High" }
    },
    accountIssueMenu: {
      message: "Select the account issue:",
      options: [
        { id: "login_issue", label: "Unable to log in", next: "accountLogin_email" },
        { id: "update_info", label: "Update account info", next: "accountUpdate_email" }
      ]
    },
    accountLogin_email: {
      message: "Please enter your registered email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "accountLogin_details" }
    },
    accountLogin_details: {
      message: "What error or issue are you seeing when trying to log in?",
      input: { field: "issueDetails", type: "textarea", placeholder: "e.g., Getting 'invalid password' error after reset", next: "accountLoginIssue" }
    },
    accountLoginIssue: {
      message: "A ticket will be created for the login issue.",
      action: { type: "create_ticket", template: "account_login_issue", department: "Account Support", priority: "Medium" }
    },
    accountUpdate_email: {
      message: "Please enter your registered email address:",
      input: { field: "email", type: "email", placeholder: "your@email.com", validation: "email", next: "accountUpdate_details" }
    },
    accountUpdate_details: {
      message: "What would you like to update? (name, phone, address, etc.)",
      input: { field: "issueDetails", type: "textarea", placeholder: "e.g., Need to update my phone number to +91 99999 00000", next: "accountUpdateIssue" }
    },
    accountUpdateIssue: {
      message: "We are raising a ticket to update your account information.",
      action: { type: "create_ticket", template: "account_update_info", department: "Account Support", priority: "Low" }
    }
  }
};

// src/controller.ts
var defaultWorkflow = default_workflow_default;
var MAX_AUTO_HOPS = 25;
var NO_STORE = { load: () => null, save: () => {
}, clear: () => {
} };
var SupportBotController = class {
  constructor(options = {}) {
    this.emitter = new Emitter();
    this.workflow = null;
    this.engine = null;
    this.store = NO_STORE;
    this.messages = [];
    this.status = "loading";
    this.retryFn = null;
    /** Bumped whenever in-flight async work must be abandoned (restart, reload, destroy). */
    this.epoch = 0;
    this.sequence = 0;
    this.validating = false;
    var _a, _b, _c;
    if (!((_a = options.api) == null ? void 0 : _a.createTicket)) resolveApiBaseUrl(options.api);
    this.options = options;
    this.labels = { ...defaultLabels, ...options.labels };
    this.profile = { ...options.profile };
    this.metadata = { ...options.metadata };
    for (const name of EVENT_NAMES) {
      const handler = (_b = options.on) == null ? void 0 : _b[name];
      if (handler) this.emitter.on(name, handler);
    }
    this.state = this.computeState();
    const source = (_c = options.workflow) != null ? _c : defaultWorkflow;
    if (typeof source === "string") {
      this.ready = this.loadRemote(source);
    } else {
      this.install(source);
      const epoch = this.epoch;
      this.ready = Promise.resolve().then(() => this.begin(epoch));
    }
  }
  /* ------------------------------ public API ------------------------------ */
  getState() {
    return this.state;
  }
  getLabels() {
    return this.labels;
  }
  getWorkflow() {
    return this.workflow;
  }
  on(event, handler) {
    return this.emitter.on(event, handler);
  }
  /** Emit an event to listeners. Used by UI layers for `open` / `close`. */
  emit(event, payload) {
    this.emitter.emit(event, payload);
  }
  /** Shorthand for `on("state", …)`. */
  subscribe(listener) {
    return this.emitter.on("state", listener);
  }
  async selectOption(optionId) {
    var _a;
    const engine = this.engine;
    if (!engine || this.status !== "ready") return;
    const { nodeId, node } = engine.snapshot();
    const option = (_a = node.options) == null ? void 0 : _a.find((item) => item.id === optionId);
    if (!option) throw new Error(`Invalid option '${optionId}' for node '${nodeId}'.`);
    const epoch = this.epoch;
    this.pushMessage("user", option.label, "text", nodeId);
    engine.chooseOption(optionId);
    this.emitter.emit("select", { nodeId, option });
    await this.enterCurrent(epoch, 0);
  }
  /** Validates and submits the answer for the current input node. */
  async submitInput(rawValue) {
    const engine = this.engine;
    if (!engine || this.status !== "ready" || this.validating) return { ok: false, error: null };
    const { nodeId, node } = engine.snapshot();
    const input = node.input;
    if (!input) throw new Error(`Node '${nodeId}' does not accept input.`);
    const value = String(rawValue != null ? rawValue : "").trim();
    if (!value && !input.optional) return { ok: false, error: this.labels.required };
    const epoch = this.epoch;
    if (value) {
      this.validating = true;
      let error;
      try {
        error = await this.validate(input, value, nodeId);
      } catch (cause) {
        this.emitter.emit("error", { error: cause, nodeId });
        error = this.labels.actionError;
      } finally {
        this.validating = false;
      }
      if (epoch !== this.epoch) return { ok: false, error: null };
      if (error) return { ok: false, error };
    }
    this.pushMessage("user", value || this.labels.skipped, "text", nodeId);
    engine.submitInput(value);
    this.emitter.emit("input", { nodeId, field: input.field, value });
    await this.enterCurrent(epoch, 0);
    return { ok: true };
  }
  /** Value to pre-fill the current input with, taken from earlier answers or the profile. */
  getInputDefault() {
    var _a, _b;
    const snapshot = (_a = this.engine) == null ? void 0 : _a.snapshot();
    const input = snapshot == null ? void 0 : snapshot.node.input;
    if (!snapshot || !input || input.prefill === false) return "";
    const value = (_b = snapshot.collectedData[input.field]) != null ? _b : this.profile[input.field];
    return value === void 0 || value === null ? "" : String(value);
  }
  back() {
    const engine = this.engine;
    if (!engine || this.status !== "ready" && this.status !== "error") return;
    if (!engine.goBack()) return;
    this.retryFn = null;
    const { nodeId, node } = engine.snapshot();
    this.pushMessage("bot", this.format(node.message), "text", nodeId);
    this.emitter.emit("back", { nodeId });
    this.setStatus("ready");
  }
  restart() {
    if (!this.engine) {
      void this.retry();
      return;
    }
    const epoch = ++this.epoch;
    this.engine.restart();
    this.messages = [];
    this.retryFn = null;
    this.store.clear();
    this.emitter.emit("restart", void 0);
    void this.enterCurrent(epoch, 0);
  }
  /** Re-runs whatever failed last (an action, or loading the workflow). */
  async retry() {
    const retryFn = this.retryFn;
    if (this.status !== "error" || !retryFn) return;
    this.retryFn = null;
    await retryFn();
  }
  setProfile(profile) {
    this.profile = { ...profile };
    this.publish();
  }
  setMetadata(metadata) {
    this.metadata = { ...metadata };
  }
  /** Replaces the label overrides; anything not given falls back to the defaults. */
  setLabels(labels) {
    this.labels = { ...defaultLabels, ...labels };
    this.publish();
  }
  destroy() {
    this.epoch++;
    this.emitter.clear();
  }
  /* ------------------------------- internals ------------------------------ */
  install(workflow) {
    var _a, _b, _c, _d, _e;
    validateWorkflow(workflow, {
      actions: [...Object.keys(builtinActions), ...Object.keys((_a = this.options.actions) != null ? _a : {})],
      validators: [...Object.keys(builtinValidators), ...Object.keys((_b = this.options.validators) != null ? _b : {})]
    });
    this.workflow = workflow;
    this.engine = createWorkflowEngine(workflow);
    this.store = createConversationStore(
      (_c = this.options.persist) != null ? _c : "session",
      (_e = this.options.storageKey) != null ? _e : `oneplay-support-bot:${(_d = workflow.id) != null ? _d : "default"}`
    );
  }
  async loadRemote(url) {
    const epoch = ++this.epoch;
    this.retryFn = null;
    this.messages = [];
    this.setStatus("loading");
    try {
      const workflow = await fetchWorkflow(this.options.api, url);
      if (epoch !== this.epoch) return;
      this.install(workflow);
    } catch (error) {
      if (epoch !== this.epoch) return;
      console.error("[support-bot] Unable to load workflow:", error);
      this.retryFn = () => this.loadRemote(url);
      this.pushMessage("bot", this.labels.workflowLoadError, "error");
      this.setStatus("error");
      this.emitter.emit("error", { error, nodeId: null });
      return;
    }
    await this.begin(epoch);
  }
  async begin(epoch) {
    const engine = this.engine;
    const workflow = this.workflow;
    if (epoch !== this.epoch || !engine || !workflow) return;
    const saved = this.store.load();
    if (saved && engine.restore(saved.engine)) {
      this.messages = saved.messages;
      if (saved.failed && engine.snapshot().node.action) {
        this.retryFn = () => this.runAction(this.epoch, 0);
        this.setStatus("error");
      } else {
        this.setStatus("ready");
      }
      this.emitter.emit("ready", { workflow });
      return;
    }
    const entering = this.enterCurrent(epoch, 0);
    this.emitter.emit("ready", { workflow });
    await entering;
  }
  async enterCurrent(epoch, hops) {
    const { nodeId, node } = this.engine.snapshot();
    this.pushMessage("bot", this.format(node.message), "text", nodeId);
    this.emitter.emit("node", { nodeId, node });
    if (!node.action) {
      this.setStatus("ready");
      return;
    }
    await this.runAction(epoch, hops);
  }
  async runAction(epoch, hops) {
    var _a, _b, _c;
    const engine = this.engine;
    const workflow = this.workflow;
    const { nodeId, node } = engine.snapshot();
    const action = node.action;
    this.retryFn = null;
    this.setStatus("busy");
    let next;
    try {
      const handler = (_b = (_a = this.options.actions) == null ? void 0 : _a[action.type]) != null ? _b : builtinActions[action.type];
      if (!handler) throw new Error(`No handler registered for action '${action.type}'.`);
      const raw = await handler(action, this.actionContext(nodeId, node, epoch));
      if (epoch !== this.epoch) return;
      const result = typeof raw === "string" ? { text: raw } : raw != null ? raw : {};
      next = (_c = result.next) != null ? _c : node.next;
      if (next !== void 0 && !workflow.nodes[next]) {
        throw new Error(`Action '${action.type}' pointed to unknown node '${next}'.`);
      }
      if (next !== void 0 && hops >= MAX_AUTO_HOPS) {
        throw new Error("Workflow keeps auto-advancing; check for a loop of `next` nodes.");
      }
      if (result.data) engine.setData(result.data);
      if (result.text) this.pushMessage("bot", result.text, "text", nodeId);
      this.emitter.emit("action", { nodeId, action, result });
    } catch (error) {
      if (epoch !== this.epoch) return;
      this.retryFn = () => this.runAction(this.epoch, 0);
      this.pushMessage("bot", this.labels.actionError, "error", nodeId);
      this.setStatus("error");
      this.emitter.emit("error", { error, nodeId, action });
      return;
    }
    if (next === void 0) {
      this.setStatus("ready");
      return;
    }
    engine.goTo(next);
    await this.enterCurrent(epoch, hops + 1);
  }
  actionContext(nodeId, node, epoch) {
    const workflow = this.workflow;
    const collectedData = this.engine.snapshot().collectedData;
    return {
      nodeId,
      node,
      workflow,
      collectedData,
      profile: this.profile,
      metadata: this.metadata,
      labels: this.labels,
      createTicket: async (fields = {}) => {
        const payload = {
          workflowContext: { workflowId: workflow.id, nodeId },
          collectedData,
          ...Object.keys(this.profile).length > 0 ? { profile: this.profile } : {},
          ...Object.keys(this.metadata).length > 0 ? { metadata: this.metadata } : {},
          ...fields
        };
        const response = await createTicket(this.options.api, payload);
        this.emitter.emit("ticket", { ticketId: response == null ? void 0 : response.ticketId, payload, response });
        return response;
      },
      say: (text) => {
        if (epoch === this.epoch) this.pushMessage("bot", text, "text", nodeId);
      },
      format: (template, extra) => this.format(template, extra)
    };
  }
  async validate(input, value, nodeId) {
    var _a, _b, _c;
    const context = {
      field: input.field,
      nodeId,
      collectedData: this.engine.snapshot().collectedData,
      profile: this.profile,
      labels: this.labels
    };
    const names = input.validation === void 0 ? [] : [].concat(input.validation);
    for (const name of names) {
      const validator = (_b = (_a = this.options.validators) == null ? void 0 : _a[name]) != null ? _b : builtinValidators[name];
      if (!validator) throw new Error(`No validator registered for '${name}'.`);
      const error = await validator(value, context);
      if (error) return error;
    }
    if (input.pattern && !new RegExp(input.pattern).test(value)) {
      return (_c = input.patternMessage) != null ? _c : this.labels.invalidPattern;
    }
    return null;
  }
  format(template, extra) {
    var _a;
    return formatTemplate(template, {
      ...(_a = this.engine) == null ? void 0 : _a.snapshot().collectedData,
      profile: this.profile,
      metadata: this.metadata,
      ...extra
    });
  }
  pushMessage(sender, text, kind, nodeId) {
    const message = { id: `m${Date.now().toString(36)}-${++this.sequence}`, sender, text, kind, nodeId };
    this.messages = [...this.messages, message];
    this.emitter.emit("message", message);
    this.publish();
  }
  /** Moves to a settled status. Only settled states are persisted, so a reload never resumes mid-action. */
  setStatus(status) {
    this.status = status;
    if (this.engine && (status === "ready" || status === "error")) {
      this.store.save({ engine: this.engine.serialize(), messages: this.messages, failed: status === "error" });
    }
    this.publish();
  }
  publish() {
    this.state = this.computeState();
    this.emitter.emit("state", this.state);
  }
  computeState() {
    var _a, _b, _c, _d;
    const snapshot = (_a = this.engine) == null ? void 0 : _a.snapshot();
    const settled = this.status === "ready" || this.status === "error";
    return {
      status: this.status,
      nodeId: (_b = snapshot == null ? void 0 : snapshot.nodeId) != null ? _b : null,
      node: (_c = snapshot == null ? void 0 : snapshot.node) != null ? _c : null,
      messages: this.messages,
      collectedData: (_d = snapshot == null ? void 0 : snapshot.collectedData) != null ? _d : {},
      canGoBack: settled && Boolean(snapshot == null ? void 0 : snapshot.canGoBack),
      canRetry: this.status === "error" && this.retryFn !== null
    };
  }
};

// src/ui/styles.ts
var DARK_DEFAULTS = `
  --d-primary: #6b9bff;
  --d-primary-contrast: #0b1220;
  --d-background: #151a26;
  --d-surface: #0f131c;
  --d-text: #e8edf7;
  --d-muted-text: #98a4bb;
  --d-border: #2a3347;
  --d-bot-bubble: #232c40;
  --d-error: #ff8080;
  --d-shadow: 0 18px 48px rgba(0, 0, 0, 0.55);
`;
var STYLES = `
:host { display: block; }

.osb-root {
  --d-primary: #4a7cdf;
  --d-primary-contrast: #ffffff;
  --d-background: #ffffff;
  --d-surface: #f8faff;
  --d-text: #17223b;
  --d-muted-text: #60708b;
  --d-border: #dbe3f0;
  --d-bot-bubble: #eaf1ff;
  --d-error: #d03e3e;
  --d-shadow: 0 18px 48px rgba(23, 34, 59, 0.22);
}
.osb-root[data-scheme="dark"] {${DARK_DEFAULTS}}
@media (prefers-color-scheme: dark) {
  .osb-root[data-scheme="auto"] {${DARK_DEFAULTS}}
}

.osb-root {
  --_primary: var(--osb-primary, var(--d-primary));
  --_primary-contrast: var(--osb-primary-contrast, var(--d-primary-contrast));
  --_background: var(--osb-background, var(--d-background));
  --_surface: var(--osb-surface, var(--d-surface));
  --_text: var(--osb-text, var(--d-text));
  --_muted-text: var(--osb-muted-text, var(--d-muted-text));
  --_border: var(--osb-border, var(--d-border));
  --_bot-bubble: var(--osb-bot-bubble, var(--d-bot-bubble));
  --_bot-bubble-text: var(--osb-bot-bubble-text, var(--_text));
  --_user-bubble: var(--osb-user-bubble, var(--_primary));
  --_user-bubble-text: var(--osb-user-bubble-text, var(--_primary-contrast));
  --_header-background: var(--osb-header-background, var(--_primary));
  --_header-text: var(--osb-header-text, var(--_primary-contrast));
  --_error: var(--osb-error, var(--d-error));
  --_radius: var(--osb-radius, 16px);
  --_bubble-radius: var(--osb-bubble-radius, 14px);
  --_shadow: var(--osb-shadow, var(--d-shadow));
  --_z-index: var(--osb-z-index, 2147483000);
  --_offset: var(--osb-offset, 20px);
  --_launcher-size: var(--osb-launcher-size, 56px);

  font-family: var(--osb-font-family, Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--osb-font-size, 15px);
  line-height: 1.45;
  color: var(--_text);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.osb-root, .osb-root *, .osb-root *::before, .osb-root *::after { box-sizing: border-box; }
.osb-root [hidden] { display: none !important; }
.osb-root button, .osb-root input, .osb-root textarea { font: inherit; margin: 0; }
.osb-root button { cursor: pointer; }
.osb-root button:disabled { opacity: 0.5; cursor: not-allowed; }
.osb-root :focus-visible { outline: 2px solid var(--_primary); outline-offset: 2px; }

/* ---------- panel ---------- */
.osb-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--_background);
  border: 1px solid var(--_border);
  border-radius: var(--_radius);
}
.osb-root[data-mode="inline"] .osb-panel {
  width: 100%;
  max-width: var(--osb-width, 100%);
  height: var(--osb-height, 560px);
}
.osb-root[data-mode="floating"] .osb-panel {
  position: fixed;
  z-index: var(--_z-index);
  right: var(--_offset);
  bottom: calc(var(--_offset) + var(--_launcher-size) + 12px);
  width: min(var(--osb-width, 380px), calc(100vw - 2 * var(--_offset)));
  height: min(var(--osb-height, 600px), calc(100vh - 2 * var(--_offset) - var(--_launcher-size) - 12px));
  box-shadow: var(--_shadow);
  transform-origin: bottom right;
  transition: opacity 0.18s ease, transform 0.18s ease, visibility 0.18s;
}
.osb-root[data-mode="floating"][data-launcher="false"] .osb-panel {
  bottom: var(--_offset);
  height: min(var(--osb-height, 600px), calc(100vh - 2 * var(--_offset)));
}
.osb-root[data-mode="floating"][data-position="bottom-left"] .osb-panel {
  right: auto;
  left: var(--_offset);
  transform-origin: bottom left;
}
.osb-root[data-mode="floating"]:not([data-open]) .osb-panel {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(12px) scale(0.97);
}

/* ---------- launcher ---------- */
.osb-launcher {
  position: fixed;
  z-index: var(--_z-index);
  right: var(--_offset);
  bottom: var(--_offset);
  width: var(--_launcher-size);
  height: var(--_launcher-size);
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--_primary);
  color: var(--_primary-contrast);
  box-shadow: var(--_shadow);
  transition: transform 0.15s ease;
}
.osb-launcher:hover { transform: scale(1.06); }
.osb-launcher svg { width: 45%; height: 45%; }
.osb-root[data-position="bottom-left"] .osb-launcher { right: auto; left: var(--_offset); }
.osb-launcher .osb-icon-close, .osb-root[data-open] .osb-launcher .osb-icon-chat { display: none; }
.osb-root[data-open] .osb-launcher .osb-icon-close { display: block; }

/* ---------- header ---------- */
.osb-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: var(--_header-background);
  color: var(--_header-text);
}
.osb-heading { flex: 1; min-width: 0; }
.osb-title { margin: 0; font-size: 1.05em; font-weight: 600; }
.osb-subtitle { margin: 2px 0 0; font-size: 0.85em; opacity: 0.85; }
.osb-close {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
}
.osb-close:hover { background: rgba(127, 127, 127, 0.25); }
.osb-close svg { width: 16px; height: 16px; }

/* ---------- messages ---------- */
.osb-messages {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--_surface);
}
.osb-message {
  max-width: 85%;
  padding: 10px 14px;
  border-radius: var(--_bubble-radius);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.osb-message[data-enter], .osb-message[data-typing] { animation: osb-pop 0.18s ease-out; }
.osb-message[data-sender="bot"] {
  align-self: flex-start;
  border-bottom-left-radius: 4px;
  background: var(--_bot-bubble);
  color: var(--_bot-bubble-text);
}
.osb-message[data-sender="user"] {
  align-self: flex-end;
  border-bottom-right-radius: 4px;
  background: var(--_user-bubble);
  color: var(--_user-bubble-text);
}
.osb-message[data-kind="error"] {
  background: color-mix(in srgb, var(--_error) 12%, var(--_background));
  color: var(--_error);
}
.osb-typing { display: inline-flex; gap: 4px; align-items: center; min-height: 1.45em; }
.osb-typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.35;
  animation: osb-blink 1.2s infinite ease-in-out;
}
.osb-typing span:nth-child(2) { animation-delay: 0.2s; }
.osb-typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes osb-blink { 0%, 80%, 100% { opacity: 0.25; } 40% { opacity: 0.9; } }
@keyframes osb-pop { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

/* ---------- footer ---------- */
.osb-footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px;
  border-top: 1px solid var(--_border);
  background: var(--_background);
}
.osb-options { display: flex; flex-wrap: wrap; gap: 8px; max-height: 180px; overflow-y: auto; }
.osb-option {
  padding: 8px 14px;
  border: 1px solid color-mix(in srgb, var(--_primary) 45%, var(--_border));
  border-radius: 999px;
  background: var(--_background);
  color: var(--_text);
  text-align: left;
  transition: background 0.15s, border-color 0.15s;
}
.osb-option:hover:not(:disabled) {
  border-color: var(--_primary);
  background: color-mix(in srgb, var(--_primary) 12%, var(--_background));
}
.osb-form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; margin: 0; }
.osb-input {
  flex: 1 1 0%;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--_border);
  border-radius: 10px;
  background: var(--_background);
  color: var(--_text);
  resize: none;
  transition: border-color 0.15s;
}
.osb-input::placeholder { color: var(--_muted-text); opacity: 0.8; }
.osb-input:focus, .osb-input:focus-visible { outline: none; border-color: var(--_primary); }
.osb-input[aria-invalid="true"] { border-color: var(--_error); }
.osb-send {
  padding: 10px 18px;
  border: 0;
  border-radius: 10px;
  background: var(--_primary);
  color: var(--_primary-contrast);
  white-space: nowrap;
  transition: filter 0.15s;
}
.osb-send:hover:not(:disabled) { filter: brightness(0.92); }
.osb-error { width: 100%; margin: 0; font-size: 0.85em; color: var(--_error); }
.osb-controls { display: flex; justify-content: space-between; gap: 8px; }
.osb-control {
  padding: 4px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--_muted-text);
  font-size: 0.85em;
}
.osb-control:hover:not(:disabled) { background: var(--_surface); color: var(--_text); }

@media (max-width: 480px) {
  .osb-root[data-mode="floating"] .osb-panel,
  .osb-root[data-mode="floating"][data-launcher="false"] .osb-panel {
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
  }
  .osb-root[data-mode="floating"][data-open]:not([data-header="false"]) .osb-launcher { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .osb-root *, .osb-root *::before { animation: none !important; transition: none !important; }
}
`;

// src/ui/widget.ts
var ICON_CHAT = '<svg class="osb-icon-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.7 8.7 0 0 1-3.8-.9L3 20.5l1.7-5A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>';
var ICON_CLOSE = '<svg class="osb-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
var STYLE_MARKER = "data-oneplay-support-bot-styles";
function el(tag, name, attributes = {}) {
  const node = document.createElement(tag);
  node.className = `osb-${name}`;
  node.setAttribute("part", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}
function toCssVariable(token) {
  return token.startsWith("--") ? token : `--osb-${token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}
function resolveContainer(container) {
  if (!container) return null;
  if (typeof container !== "string") return container;
  const found = document.querySelector(container);
  if (!found) throw new Error(`Support bot container '${container}' was not found.`);
  return found;
}
function createSupportBot(options = {}) {
  var _a, _b, _c, _d;
  if (typeof document === "undefined") {
    throw new Error("createSupportBot() needs a browser. Call it on the client (e.g. inside useEffect / ngAfterViewInit).");
  }
  const container = resolveContainer(options.container);
  const mode = (_a = options.mode) != null ? _a : container ? "inline" : "floating";
  const floating = mode === "floating";
  const controller = new SupportBotController(options);
  const host = container != null ? container : document.body.appendChild(document.createElement("div"));
  if (!container) host.setAttribute("data-oneplay-support-bot", "");
  const useShadow = options.shadow !== false && typeof host.attachShadow === "function";
  const mount = useShadow ? (_b = host.shadowRoot) != null ? _b : host.attachShadow({ mode: "open" }) : host;
  const ownedNodes = [];
  if (useShadow) {
    mount.replaceChildren();
    const style = document.createElement("style");
    style.textContent = STYLES;
    mount.appendChild(style);
  } else if (!document.head.querySelector(`style[${STYLE_MARKER}]`)) {
    const style = document.createElement("style");
    style.setAttribute(STYLE_MARKER, "");
    style.textContent = STYLES;
    document.head.appendChild(style);
  }
  if (options.customCss) {
    const style = document.createElement("style");
    style.textContent = options.customCss;
    (useShadow ? mount : document.head).appendChild(style);
    ownedNodes.push(style);
  }
  const root = el("div", "root", {
    "data-mode": mode,
    "data-position": (_c = options.position) != null ? _c : "bottom-right",
    "data-scheme": (_d = options.colorScheme) != null ? _d : "light"
  });
  ownedNodes.push(root);
  const panel = el("section", "panel", floating ? { role: "dialog" } : { role: "region" });
  const header = el("header", "header");
  const heading = el("div", "heading");
  const title = el("h2", "title");
  const subtitle = el("p", "subtitle");
  heading.append(title, subtitle);
  header.append(heading);
  const closeButton = el("button", "close", { type: "button" });
  closeButton.innerHTML = ICON_CLOSE;
  if (floating) header.append(closeButton);
  if (options.showHeader === false) {
    header.hidden = true;
    root.setAttribute("data-header", "false");
  }
  const messageList = el("div", "messages", { role: "log", "aria-live": "polite" });
  const typing = el("div", "message", { "data-sender": "bot", "data-typing": "", role: "status" });
  typing.setAttribute("part", "message message-bot typing");
  const dots = document.createElement("span");
  dots.className = "osb-typing";
  dots.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
  typing.append(dots);
  const footer = el("footer", "footer");
  const optionList = el("div", "options");
  const form = el("form", "form", { novalidate: "" });
  const errorText = el("p", "error", { role: "alert" });
  const errorId = `osb-error-${Math.random().toString(36).slice(2, 8)}`;
  errorText.id = errorId;
  const controls = el("div", "controls");
  const backButton = el("button", "control", { type: "button", "data-action": "back" });
  const restartButton = el("button", "control", { type: "button", "data-action": "restart" });
  controls.append(backButton, restartButton);
  footer.append(optionList, form, controls);
  panel.append(header, messageList, footer);
  let launcher = null;
  if (floating && options.launcher !== false) {
    launcher = el("button", "launcher", { type: "button", "aria-haspopup": "dialog" });
    launcher.innerHTML = ICON_CHAT + ICON_CLOSE;
    root.append(panel, launcher);
  } else {
    if (floating) root.setAttribute("data-launcher", "false");
    root.append(panel);
  }
  mount.appendChild(root);
  let appliedTokens = [];
  function setTheme(theme) {
    for (const name of appliedTokens) root.style.removeProperty(name);
    appliedTokens = [];
    for (const [token, value] of Object.entries(theme != null ? theme : {})) {
      if (value === void 0 || value === null || value === "") continue;
      const name = toCssVariable(token);
      root.style.setProperty(name, String(value));
      appliedTokens.push(name);
    }
  }
  setTheme(options.theme);
  let renderedMessages = [];
  let interactionKey = "";
  let currentField = null;
  let submitting = false;
  let engaged = false;
  let isOpen = floating ? Boolean(options.open) : true;
  let destroyed = false;
  function createBubble(message) {
    var _a2;
    const bubble = el("div", "message", { "data-sender": message.sender, "data-kind": message.kind });
    bubble.setAttribute("part", `message message-${message.sender}${message.kind === "error" ? " message-error" : ""}`);
    const custom = (_a2 = options.renderMessage) == null ? void 0 : _a2.call(options, message);
    if (custom && typeof custom === "object") bubble.append(custom);
    else bubble.textContent = typeof custom === "string" ? custom : message.text;
    return bubble;
  }
  function renderMessages(state) {
    const { messages } = state;
    const isAppend = renderedMessages.length <= messages.length && renderedMessages.every((item, index) => item.id === messages[index].id);
    if (!isAppend) {
      messageList.replaceChildren();
      renderedMessages = [];
    }
    const showTyping = state.status === "busy" || state.status === "loading";
    const changed = renderedMessages.length !== messages.length || showTyping !== typing.isConnected;
    const animate = renderedMessages.length > 0 || messages.length === 1;
    for (let index = renderedMessages.length; index < messages.length; index++) {
      const bubble = createBubble(messages[index]);
      bubble.toggleAttribute("data-enter", animate);
      messageList.appendChild(bubble);
    }
    renderedMessages = messages;
    if (showTyping) messageList.appendChild(typing);
    else typing.remove();
    if (changed) messageList.scrollTop = messageList.scrollHeight;
  }
  function showError(message) {
    errorText.textContent = message != null ? message : "";
    errorText.hidden = !message;
    if (!currentField) return;
    if (message) {
      currentField.setAttribute("aria-invalid", "true");
      currentField.setAttribute("aria-describedby", errorId);
    } else {
      currentField.removeAttribute("aria-invalid");
      currentField.removeAttribute("aria-describedby");
    }
  }
  function buildField(input, labels) {
    var _a2, _b2;
    const placeholder = (_a2 = input.placeholder) != null ? _a2 : labels.inputPlaceholder;
    let field;
    if (input.type === "textarea") {
      field = el("textarea", "input", { rows: "3" });
      field.addEventListener("keydown", (event) => {
        const keyEvent = event;
        if (keyEvent.key !== "Enter" || keyEvent.shiftKey || keyEvent.isComposing) return;
        keyEvent.preventDefault();
        void submit();
      });
    } else {
      field = el("input", "input", { type: (_b2 = input.type) != null ? _b2 : "text" });
      if (input.type === "email") field.setAttribute("autocomplete", "email");
      if (input.type === "tel") field.setAttribute("autocomplete", "tel");
    }
    field.name = input.field;
    field.placeholder = placeholder;
    field.setAttribute("aria-label", placeholder);
    field.value = controller.getInputDefault();
    field.addEventListener("input", () => showError(null));
    return field;
  }
  function renderInteraction(state, labels) {
    var _a2, _b2;
    const kind = state.status === "error" ? "error" : state.status === "ready" ? "ready" : "pending";
    const key = `${kind}|${state.nodeId}`;
    if (key !== interactionKey) {
      interactionKey = key;
      optionList.replaceChildren();
      form.replaceChildren();
      currentField = null;
      showError(null);
      if (kind === "error" && state.canRetry) {
        const retry = el("button", "option", { type: "button", "data-action": "retry" });
        retry.textContent = labels.retry;
        retry.addEventListener("click", () => void controller.retry());
        optionList.append(retry);
      } else if (kind === "ready" && ((_a2 = state.node) == null ? void 0 : _a2.options)) {
        for (const option of state.node.options) {
          const button = el("button", "option", { type: "button", "data-option-id": option.id });
          button.textContent = option.label;
          button.addEventListener("click", () => void controller.selectOption(option.id));
          optionList.append(button);
        }
      } else if (kind === "ready" && ((_b2 = state.node) == null ? void 0 : _b2.input)) {
        currentField = buildField(state.node.input, labels);
        const send = el("button", "send", { type: "submit" });
        send.textContent = labels.send;
        form.append(currentField, send, errorText);
      }
      optionList.hidden = optionList.childElementCount === 0;
      form.hidden = currentField === null;
      if (engaged && isOpen) focusInteraction();
    }
    backButton.disabled = !state.canGoBack;
    restartButton.disabled = state.status === "loading";
  }
  function focusInteraction() {
    const target = currentField != null ? currentField : optionList.querySelector("button");
    target == null ? void 0 : target.focus({ preventScroll: true });
  }
  function render() {
    if (destroyed) return;
    const state = controller.getState();
    const labels = controller.getLabels();
    title.textContent = labels.title;
    subtitle.textContent = labels.subtitle;
    subtitle.hidden = !labels.subtitle;
    panel.setAttribute("aria-label", labels.title);
    closeButton.setAttribute("aria-label", labels.close);
    typing.setAttribute("aria-label", labels.typing);
    backButton.textContent = labels.back;
    restartButton.textContent = labels.restart;
    if (launcher) {
      launcher.setAttribute("aria-label", isOpen ? labels.close : labels.open);
      launcher.setAttribute("aria-expanded", String(isOpen));
    }
    root.toggleAttribute("data-open", isOpen);
    root.setAttribute("data-status", state.status);
    renderMessages(state);
    renderInteraction(state, labels);
  }
  async function submit() {
    const field = currentField;
    if (!field || submitting) return;
    submitting = true;
    let result;
    try {
      result = await controller.submitInput(field.value);
    } finally {
      submitting = false;
    }
    if (field !== currentField) return;
    if (result.ok) {
      field.value = "";
    } else if (result.error) {
      showError(result.error);
      field.focus({ preventScroll: true });
    }
  }
  function setOpen(next) {
    if (!floating || destroyed || next === isOpen) return;
    isOpen = next;
    render();
    controller.emit(next ? "open" : "close", void 0);
    if (next) {
      engaged = true;
      messageList.scrollTop = messageList.scrollHeight;
      focusInteraction();
    } else {
      const active = useShadow ? mount.activeElement : document.activeElement;
      if (active && panel.contains(active)) launcher == null ? void 0 : launcher.focus({ preventScroll: true });
    }
  }
  root.addEventListener("pointerdown", () => engaged = true);
  root.addEventListener("keydown", (event) => {
    engaged = true;
    if (event.key === "Escape" && floating && isOpen) setOpen(false);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    engaged = true;
    void submit();
  });
  backButton.addEventListener("click", () => controller.back());
  restartButton.addEventListener("click", () => controller.restart());
  closeButton.addEventListener("click", () => setOpen(false));
  launcher == null ? void 0 : launcher.addEventListener("click", () => setOpen(!isOpen));
  const unsubscribe = controller.subscribe(render);
  render();
  return {
    controller,
    element: host,
    ready: controller.ready,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen),
    isOpen: () => isOpen,
    restart: () => controller.restart(),
    back: () => controller.back(),
    getState: () => controller.getState(),
    setProfile: (profile) => controller.setProfile(profile),
    setMetadata: (metadata) => controller.setMetadata(metadata),
    setLabels(labels) {
      interactionKey = "";
      controller.setLabels(labels);
    },
    setTheme,
    setColorScheme: (scheme) => root.setAttribute("data-scheme", scheme),
    on: (event, handler) => controller.on(event, handler),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unsubscribe();
      controller.destroy();
      for (const node of ownedNodes) node.remove();
      if (useShadow) mount.replaceChildren();
      if (!container) host.remove();
    }
  };
}



















exports.ACTION_TYPES = ACTION_TYPES; exports.builtinActions = builtinActions; exports.API_BASE_URLS = API_BASE_URLS; exports.DEFAULT_ENVIRONMENT = DEFAULT_ENVIRONMENT; exports.SupportBotApiError = SupportBotApiError; exports.defaultLabels = defaultLabels; exports.formatTemplate = formatTemplate; exports.EVENT_NAMES = EVENT_NAMES; exports.builtinValidators = builtinValidators; exports.createWorkflowEngine = createWorkflowEngine; exports.WorkflowValidationError = WorkflowValidationError; exports.findWorkflowIssues = findWorkflowIssues; exports.validateWorkflow = validateWorkflow; exports.defineWorkflow = defineWorkflow; exports.defaultWorkflow = defaultWorkflow; exports.SupportBotController = SupportBotController; exports.createSupportBot = createSupportBot;
