/** Uses the language as npm would give it (see packed.mjs). */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { smokePacked } from "./packed.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
// The project it runs in has no jsdom of its own.
const jsdom = import.meta.resolve("jsdom");

smokePacked({
  packageDir: path.resolve(here, ".."),
  beside: ["@splatlabsgames/splat-script", "codemirror"],
  before: `
import jsdom from ${JSON.stringify(pathToFileURL(fileURLToPath(jsdom)).href)};
const { window } = new jsdom.JSDOM("<body></body>", { pretendToBeVisual: true });
for (const name of ["document", "navigator", "MutationObserver", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"])
  Object.defineProperty(globalThis, name, { configurable: true, value: window[name] });
globalThis.window = window;
`,
  after: `
import assert from "node:assert/strict";
import { ensureSyntaxTree } from "@codemirror/language";
const source = view.state.doc.toString();
const found: string[] = [];
ensureSyntaxTree(view.state, source.length)!.iterate({
  enter({ type, name, from, to }) {
    if (!type.isTop && name) found.push(name + " " + source.slice(from, to));
  },
});
assert.deepEqual(found.slice(0, 4), ["Event when", "Who I", "Event start", "Step say"]);
assert.ok(found.includes("Variable @name"));
assert.match(view.contentDOM.innerHTML, /<span class="[^"]+">when<\\/span>/);
assert.ok(colors);
process.exit(0);
`,
});
