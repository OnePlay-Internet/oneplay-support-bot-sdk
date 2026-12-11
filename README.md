# @oneplay/support-bot-sdk

Embeddable, guided support bot. One framework-agnostic core with thin adapters for
React, Angular, jQuery and plain HTML. No runtime dependencies.

- **Drop-in**: one component / one tag / one script line.
- **Themeable**: CSS variables, `::part()` selectors, light/dark schemes, custom CSS, or fully headless.
- **Custom workflows**: JSON-defined flows with your own actions, validators and branching.

| You use | Import | Section |
| --- | --- | --- |
| React | `@oneplay/support-bot-sdk/react` | [React](#react) |
| Angular / Vue / Svelte | `@oneplay/support-bot-sdk/element` | [Angular](#angular) |
| jQuery | `@oneplay/support-bot-sdk/jquery` or the script tag | [jQuery](#jquery) |
| Plain HTML | `dist/support-bot.global.js` | [Script tag](#script-tag) |
| Anything else | `@oneplay/support-bot-sdk` | [Vanilla JS](#vanilla-js) |

### Install

Install straight from this git repository, pinned to a release tag. Release tags contain the
built `dist/`, so nothing is compiled on install.

```bash
# SSH (private repo, uses your git credentials)
npm install "git+ssh://git@<git-host>/<org>/support-bot-sdk.git#v0.1.0"

# HTTPS
npm install "git+https://<git-host>/<org>/support-bot-sdk.git#v0.1.0"

# GitHub shorthand
npm install "github:<org>/support-bot-sdk#v0.1.0"
```

This adds `"@oneplay/support-bot-sdk": "git+…#v0.1.0"` to your `package.json`; import it by package name
as shown below. yarn and pnpm accept the same URLs. Always pin a tag (`#vX.Y.Z`): branches don't contain `dist/`.
To upgrade, change the tag and run `npm install` again. In CI, give the runner read access to the repository
(a deploy key for SSH, or a read-only token in the HTTPS URL).

Plain-HTML pages can use `node_modules/@oneplay/support-bot-sdk/dist/support-bot.global.js`, or take that
file from a release tag and host it yourself.

Every client app passes two things in `api`:

- `environment`: `"staging"` or `"prod"` (default). The SDK knows each environment's support backend URL;
  there is no URL to configure.
- `key`: the app's **API key** for that environment, from the support team (see [API keys](#api-keys)).

---

## Quick start

### React

```jsx
import { SupportBot } from "@oneplay/support-bot-sdk/react";

export function Help({ user }) {
  return (
    <SupportBot
      mode="floating"                       // or "inline" to fill its container
      api={{ environment: "prod", key: "osb_…" }}
      profile={{ id: user.id, name: user.name, email: user.email }}
      theme={{ primary: "#e4572e", radius: "8px" }}
      labels={{ title: "Need help?" }}
      onTicket={({ ticketId }) => analytics.track("ticket_created", { ticketId })}
    />
  );
}
```

Inline functions and objects are safe: handlers are always read from the latest render,
and the conversation is only reset when the `workflow` or a layout option really changes.
A `ref` gives you the [instance](#instance-api) (`ref.current.open()`).

For a completely custom UI use the headless hook:

```jsx
import { useSupportBot } from "@oneplay/support-bot-sdk/react";

function MyBot() {
  const { state, selectOption, submitInput, back, restart } = useSupportBot({ api: { environment: "prod", key } });
  // render state.messages, state.node?.options, state.node?.input however you like
}
```

### Angular

Option A – the web component (no wrapper needed):

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import "@oneplay/support-bot-sdk/element"; // registers <oneplay-support-bot>

@Component({
  selector: "app-help",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <oneplay-support-bot
      mode="floating"
      heading="Need help?"
      [api]="api"
      [profile]="profile"
      [theme]="theme"
      [workflow]="workflow"
      [actions]="actions"
      (osb-ticket)="onTicket($event.detail)"
    ></oneplay-support-bot>
  `
})
export class HelpComponent {
  api = { environment: "prod", key: "osb_…" };
  profile = { name: "Asha", email: "asha@example.com" };
  theme = { primary: "#e4572e" };
  workflow = undefined; // built-in workflow; or your own object
  actions = {};
  onTicket(detail: { ticketId: string }) { /* … */ }
}
```

Keep `api`, `workflow`, `actions` and `validators` as stable class fields: assigning a new
object rebuilds the widget. `profile`, `theme`, `labels` and `metadata` update live.

Option B – a typed wrapper component with `@Input`/`@Output`: copy
[`examples/angular/support-bot.component.ts`](examples/angular/support-bot.component.ts).

### jQuery

```html
<div id="help"></div>
<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script src="/path/to/support-bot.global.js"></script>
<script>
  $("#help").supportBot({ api: { environment: "prod", key: "osb_…" }, theme: { primary: "#7c3aed" } });

  $("#help").on("supportbot:ticket", (event, detail) => console.log(detail.ticketId));
  $("#help").supportBot("restart");                 // call any instance method
  const bot = $("#help").supportBot("instance");    // or grab the instance
  $.supportBot({ api: { environment: "prod", key } }); // floating launcher, no element needed
</script>
```

With a bundler: `import { registerJQueryPlugin } from "@oneplay/support-bot-sdk/jquery"; registerJQueryPlugin($);`

### Script tag

```html
<!-- Floating launcher with the built-in workflow, in one line -->
<script src="/path/to/support-bot.global.js" data-auto-init data-environment="prod" data-api-key="osb_…"></script>
```

Other optional `data-` attributes: `data-heading`, `data-primary-color`, `data-position`, `data-color-scheme`, `data-workflow-url`.
For more control skip `data-auto-init` and call `OneplaySupportBot.init({ …options })`.
The same file also registers the web component:

```html
<oneplay-support-bot mode="inline" heading="Billing help" environment="prod" api-key="osb_…"></oneplay-support-bot>
```

Element attributes: `mode`, `position`, `color-scheme`, `heading`, `subheading`, `environment`, `api-key`, `workflow-url`,
`persist`, `storage-key`, `open`. Everything else is a property (`el.workflow = …`, `el.actions = …`, `el.options = {…}`).
Events are DOM `CustomEvent`s named `osb-<event>` with the payload in `event.detail`.

### Vanilla JS

```js
import { createSupportBot } from "@oneplay/support-bot-sdk";

const bot = createSupportBot({
  container: "#help",                 // omit for a floating launcher
  api: { environment: "prod", key: "osb_…" }
});
bot.on("ticket", ({ ticketId }) => console.log(ticketId));
```

Runnable pages live in [`examples/`](examples) (`npm run build` first, then serve this folder with any static server).

---

## Customising the design

Pick the lightest tool that does the job.

**1. Theme tokens** – the `theme` option, or the same values as CSS variables anywhere above the widget:

```js
createSupportBot({ theme: { primary: "#0f766e", radius: "8px", fontFamily: "Poppins, sans-serif" }, colorScheme: "auto" });
```

```css
:root { --osb-primary: #0f766e; --osb-radius: 8px; }
.checkout-page oneplay-support-bot { --osb-height: 480px; }
```

| `theme` key | CSS variable | Default (light) |
| --- | --- | --- |
| `primary` / `primaryContrast` | `--osb-primary` / `--osb-primary-contrast` | `#4a7cdf` / `#ffffff` |
| `background` / `surface` | `--osb-background` / `--osb-surface` | `#ffffff` / `#f8faff` |
| `text` / `mutedText` / `border` | `--osb-text` / `--osb-muted-text` / `--osb-border` | `#17223b` / `#60708b` / `#dbe3f0` |
| `botBubble` / `botBubbleText` | `--osb-bot-bubble` / `--osb-bot-bubble-text` | `#eaf1ff` / text |
| `userBubble` / `userBubbleText` | `--osb-user-bubble` / `--osb-user-bubble-text` | primary / primaryContrast |
| `headerBackground` / `headerText` | `--osb-header-background` / `--osb-header-text` | primary / primaryContrast |
| `error` | `--osb-error` | `#d03e3e` |
| `fontFamily` / `fontSize` | `--osb-font-family` / `--osb-font-size` | Inter, system-ui / `15px` |
| `radius` / `bubbleRadius` | `--osb-radius` / `--osb-bubble-radius` | `16px` / `14px` |
| `width` / `height` | `--osb-width` / `--osb-height` | `380px`×`600px` floating, `100%`×`560px` inline |
| `shadow` / `zIndex` | `--osb-shadow` / `--osb-z-index` | soft shadow / `2147483000` |
| `offset` / `launcherSize` | `--osb-offset` / `--osb-launcher-size` | `20px` / `56px` |

`colorScheme` is `"light"` (default), `"dark"` or `"auto"` (follows the OS).

**2. `::part()`** – restyle any piece from your own stylesheet. The widget lives in a shadow root, so
your page CSS and the widget's CSS can never clash.

```css
.help-slot::part(header) { background: linear-gradient(90deg, #7c3aed, #db2777); }
.help-slot::part(option) { border-radius: 6px; text-transform: uppercase; }
.help-slot::part(message-user) { font-weight: 600; }
```

Parts: `root`, `panel`, `header`, `title`, `subtitle`, `close`, `messages`, `message`, `message-bot`,
`message-user`, `message-error`, `typing`, `footer`, `options`, `option`, `form`, `input`, `send`, `error`,
`controls`, `control`, `launcher`.

**3. `customCss`** – a CSS string injected after the built-in styles (classes are `osb-<part>`).
Or pass `shadow: false` to render in the light DOM and style it with your global CSS / utility classes.

**4. Text** – every string is in `labels` (`title`, `subtitle`, `send`, `back`, `restart`, `retry`,
`ticketCreated`, `actionError`, validation messages, …). Use it for copy changes and i18n.

**5. Message content** – `renderMessage(message)` returns a DOM node (or string) to render inside a bubble,
e.g. to add links or product cards.

**6. Headless** – `SupportBotController` (or `useSupportBot` in React) gives you state and actions with no UI at all.

Other layout options: `mode`, `position` (`bottom-right` | `bottom-left`), `open`, `launcher: false`
(open the panel from your own button with `bot.open()`), `showHeader: false`.

---

## Custom workflows

A workflow is plain JSON: a `startNode` and a map of `nodes`. Pass an object, or a URL to load it from
(`workflow: "https://cdn.example.com/flows/support.json"`) so flows can change without a deploy.
With no `workflow`, the built-in Oneplay support flow is used (exported as `defaultWorkflow`).

```js
import { createSupportBot, defineWorkflow } from "@oneplay/support-bot-sdk";

const workflow = defineWorkflow({
  id: "order-help",                       // namespaces the saved conversation
  startNode: "welcome",
  nodes: {
    welcome: {
      message: "Hi {{profile.name}}! What would you like to do?",
      options: [
        { id: "track", label: "Track an order", next: "askOrder" },
        { id: "agent", label: "Talk to support", next: "askIssue", set: { reason: "talk_to_support" } }
      ]
    },
    askOrder: {
      message: "Enter your order number:",
      input: { field: "orderId", placeholder: "ORD-0000", validation: "orderNumber", next: "track" }
    },
    track: { message: "Looking up {{orderId}}…", action: { type: "track_order" } },
    onTheWay: { message: "{{orderId}} arrives in {{eta}}.", options: [{ id: "menu", label: "Menu", next: "welcome" }] },
    delayed: {
      message: "Sorry, {{orderId}} is late. Raise a ticket?",
      options: [{ id: "yes", label: "Yes", next: "ticket" }, { id: "no", label: "No", next: "welcome" }]
    },
    ticket: {
      message: "On it.",
      action: { type: "create_ticket", template: "late_delivery", department: "Delivery Support", priority: "High" }
    },
    askIssue: {
      message: "Tell us what's wrong:",
      input: { field: "issueDetails", type: "textarea", next: "ticket" }
    }
  }
});

createSupportBot({
  workflow,
  validators: {
    orderNumber: (value) => (/^ORD-\d{4}$/.test(value) ? null : "Order numbers look like ORD-1234.")
  },
  actions: {
    async track_order(action, { collectedData }) {
      const order = await myApi.getOrder(collectedData.orderId);
      return order.late ? { next: "delayed" } : { next: "onTheWay", data: { eta: order.eta } };
    }
  }
});
```

Workflows are validated up front. Every broken link, duplicate option id, unknown action or unknown
validator is reported in a single `WorkflowValidationError`, so mistakes surface at startup rather than mid-conversation.

### Node reference

| Field | Meaning |
| --- | --- |
| `message` | Bot text. `{{field}}`, `{{profile.x}}` and `{{metadata.x}}` are filled in. |
| `options[]` | Buttons: `{ id, label, next, set? }`. `set` merges values into the collected data. |
| `input` | A question: `{ field, next, type?, placeholder?, validation?, pattern?, patternMessage?, optional?, prefill? }`. `type` is `text` \| `email` \| `tel` \| `number` \| `textarea`. Inputs are pre-filled from `profile[field]`. |
| `action` | `{ type, …params }`, runs when the node is entered. Options/input on the same node appear after it finishes. |
| `next` | Node to continue to automatically after the action. |

A node has `options` **or** `input` (or neither, which ends the flow; Back and Restart stay available).

### Actions

Built in: `show_answer` (`{ answer }`) and `create_ticket` (`{ template, department, priority, … }` – all fields are sent to the backend
together with the collected data, `profile` and `metadata`).

A custom action is `(action, context) => result`. It may be async; while it runs the bot shows a typing indicator,
and if it throws the user gets a retry button.

- `context`: `collectedData`, `profile`, `metadata`, `nodeId`, `node`, `workflow`, `labels`, `say(text)`, `format(template, extra)`, `createTicket(fields)`.
- `result`: nothing, a string (bot message), or `{ text?, next?, data? }`. `next` jumps to a node (branching); `data` is merged into the collected data.

### Validators

Built in: `email`, `phone`, `orderId`. A custom validator is `(value, context) => errorMessage | null` and may be async.
`input.validation` takes one name or an array; `input.pattern` adds a regular expression check.

---

## Options

| Option | Default | |
| --- | --- | --- |
| `container` | – | Element or selector. Omit for a floating launcher appended to `<body>`. |
| `mode` | `inline` with a container, else `floating` | |
| `workflow` | built-in | Object or URL. |
| `actions`, `validators` | – | See above. |
| `profile` | – | `{ id, name, email, phone, … }`. Pre-fills inputs, sent with tickets. |
| `metadata` | – | Free-form data sent with every ticket. |
| `api.environment` | `prod` | `staging` → `https://rendermix.qa.oneream.com/support-bot-api`, `prod` → `https://rendermix.oneplay.in/support-bot-api`. Anything else throws when the bot is created. |
| `api.key` | – | Your app's API key (`osb_…`), sent as `X-Api-Key`. Required by the support backend. |
| `api.headers` | – | Object or (async) function, e.g. `() => ({ Authorization: "Bearer " + token })`. |
| `api.credentials` | `include` | `fetch` credentials mode. |
| `api.ticketPath` | `/api/support/tickets` | |
| `api.createTicket` | – | `(payload) => Promise<{ ticketId }>`; replaces the HTTP call, e.g. to use your own API client. |
| `persist` | `session` | `session` \| `local` \| `false`. Conversations resume after a reload. |
| `storageKey` | `oneplay-support-bot:<workflow.id>` | |
| `labels`, `theme`, `colorScheme`, `customCss`, `shadow`, `renderMessage`, `position`, `open`, `launcher`, `showHeader` | | See [Customising the design](#customising-the-design). |
| `on` | – | `{ ticket(payload) {…}, … }`; same as calling `.on()` but never misses early events. |

## Events

`bot.on(name, handler)` returns an unsubscribe function. React: `on<Name>` props (`onTicket`, `onStateChange` for `state`).
Web component: `osb-<name>` DOM events. jQuery: `supportbot:<name>`.

| Event | Payload |
| --- | --- |
| `ready` | `{ workflow }` |
| `open`, `close`, `restart` | – |
| `message` | `{ id, sender, text, kind, nodeId }` |
| `node` | `{ nodeId, node }` |
| `select` | `{ nodeId, option }` |
| `input` | `{ nodeId, field, value }` |
| `action` | `{ nodeId, action, result }` |
| `ticket` | `{ ticketId, payload, response }` |
| `error` | `{ error, nodeId, action? }` |
| `back` | `{ nodeId }` |
| `state` | full state: `{ status, nodeId, node, messages, collectedData, canGoBack, canRetry }` |

## Instance API

`createSupportBot()` (and the React `ref`, `element.bot`, `$(…).supportBot("instance")`) returns:

`open()`, `close()`, `toggle()`, `isOpen()`, `restart()`, `back()`, `getState()`, `setProfile(profile)`,
`setMetadata(metadata)`, `setLabels(labels)`, `setTheme(theme)`, `setColorScheme(scheme)`, `on(event, handler)`,
`destroy()`, plus `ready` (promise), `element` (host node) and `controller` (the headless `SupportBotController`).

## API keys

The support team issues one key per client app and environment, restricted to that app's origins
(e.g. `https://shop.example.com`). A staging key doesn't work in prod, and the other way round.
The key is not a secret: it is in your page's JavaScript and anyone can read it. What protects it:

- it only works from the origins registered for it,
- every request with it is logged (allowed or rejected, with origin and IP),
- it can be deactivated instantly if it is misused or leaks, after which requests fail with `403 revoked_key`.

So don't share keys between apps, and ask for a new key (then switch the old one off) rather than reusing one.

Rejected requests surface as a `SupportBotApiError` on the `error` event, with `status` and `code`
(`missing_key`, `unknown_key`, `revoked_key`, `origin_not_allowed`); the user sees the generic
`actionError` text with a retry button.

## Notes

- **SSR** (Next.js, Angular Universal): importing is safe on the server; create the widget on the client only. The React component already does.
- **TypeScript**: types ship with the package (`Workflow`, `SupportBotOptions`, `ActionHandler`, `Validator`, `Theme`, …).
- **Browsers**: current Chrome, Edge, Firefox and Safari.

## Developing the SDK

```bash
npm install
npm run build        # dist/: ESM, CJS, .d.ts, support-bot.global.js
npm test             # vitest + jsdom
npm run typecheck
npm run dev          # rebuild dist/ on change
```

To try changes in a host app without releasing, point its dependency at your checkout
(`"@oneplay/support-bot-sdk": "file:../sdk"`) and run `npm run build` (or `npm run dev`) here.

## Releasing

Versions follow [semver](https://semver.org): `patch` for fixes, `minor` for new options or features, `major` for
breaking changes to options, events, workflow format or markup.

```bash
npm version patch        # or minor / major / an exact version like 1.2.0
git push --follow-tags   # publishes the branch and the new vX.Y.Z tag
```

`npm version` refuses to run on a dirty working tree, then:

1. runs `typecheck` and the tests (`preversion`),
2. bumps `version` in `package.json` and `package-lock.json`, builds, and stages `dist/` (`version`),
3. commits as `release: vX.Y.Z` and tags that commit `vX.Y.Z`. This is the commit consumers install,
4. commits `dist/` back out of the index (`postversion`), so `main` keeps ignoring build output.

`VERSION`, exported by the SDK, is stamped from `package.json` at build time. Never move or re-create a tag
that has been pushed: consumers' lockfiles pin its commit. Release a new version instead.
