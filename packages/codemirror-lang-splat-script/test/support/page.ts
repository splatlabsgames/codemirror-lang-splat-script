/** A page for an editor to be on. Import it before anything else. */
import { JSDOM } from "jsdom";

const { window } = new JSDOM("<!doctype html><body></body>", {
  pretendToBeVisual: true,
});
const here = globalThis as Record<string, unknown>;
for (const name of [
  "window",
  "document",
  "navigator",
  "MutationObserver",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "HTMLElement",
  "Node",
  "getComputedStyle",
])
  Object.defineProperty(here, name, {
    configurable: true,
    writable: true,
    value: name === "window" ? window : (window as never)[name],
  });
