import { defineConfig } from "tsup";
import { version } from "./package.json";

// Stamped into the bundles so `VERSION` always matches package.json.
const define = { __SDK_VERSION__: JSON.stringify(version) };

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      react: "src/react.ts",
      element: "src/element.ts",
      jquery: "src/jquery.ts"
    },
    format: ["esm", "cjs"],
    dts: true,
    splitting: true,
    target: "es2019",
    define,
    external: ["react"]
  },
  {
    // Script-tag build: exposes window.OneplaySupportBot.
    entry: { "support-bot": "src/global.ts" },
    format: ["iife"],
    globalName: "OneplaySupportBot",
    minify: true,
    target: "es2019",
    define
  }
]);
