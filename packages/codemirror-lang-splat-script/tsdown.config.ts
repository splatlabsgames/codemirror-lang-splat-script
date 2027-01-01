import { defineConfig } from "tsdown";

/** Builds what npm gets. What it imports stays outside it. */
export default defineConfig({
  entry: "src/index.ts",
  format: "esm",
  platform: "neutral",
  target: "es2022",
  dts: true,
  sourcemap: true,
  clean: true,
});
