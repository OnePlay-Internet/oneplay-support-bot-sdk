/**
 * Every colour, size and font is read from a public `--osb-*` custom property
 * with a built-in fallback, so the widget can be themed from the `theme` option,
 * from page CSS (`:root { --osb-primary: … }`) or per element. Custom properties
 * inherit through the shadow boundary; structural overrides go through `::part()`.
 */

const DARK_DEFAULTS = `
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

export const STYLES = `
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
