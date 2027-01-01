/**
 * Tries what npm would get, not what this repository uses: packs the package,
 * installs it in an empty project in a temp folder, and uses it there as a
 * customer would. This repository reads `src`, so only this catches a build or
 * an `exports` map that doesn't work once published.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const step = (label) => console.log(`smoke: ${label}`);

const problem = (message) => {
  throw new Error(message);
};

function run(command, args, cwd) {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    process.stderr.write(`${error.stdout ?? ""}${error.stderr ?? ""}`);
    throw new Error(`${command} ${args.join(" ")} failed`);
  }
}

const manifest = (dir) =>
  JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));

/** Packs a package, which builds it first, and gives the file's path. */
function pack(packageDir, into) {
  run("pnpm", ["pack", "--pack-destination", into], packageDir);
  const made = fs.readdirSync(into).find((file) => file.endsWith(".tgz"));
  return made
    ? path.join(into, made)
    : problem(`pnpm pack made nothing in ${packageDir}`);
}

/** A README's `ts` blocks, joined in order: one program. */
function readmeProgram(packageDir) {
  const readme = fs.readFileSync(path.join(packageDir, "README.md"), "utf8");
  const blocks = [...readme.matchAll(/```ts\n([\s\S]*?)```/g)];
  if (!blocks.length) problem("the README has no ts blocks to try");
  return blocks.map((block) => block[1]).join("\n");
}

/**
 * - `packageDir`: the package.
 * - `beside`: packages that a customer has too, at the versions used here.
 * - `before` and `after`: what to run before and after the README's program,
 *   which is an ES module.
 */
export function smokePacked({ packageDir, beside, before, after }) {
  const { name, devDependencies } = manifest(packageDir);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "splat-smoke-"));
  try {
    step("packing (this builds dist first)");
    const packed = pack(packageDir, temp);

    const customer = path.join(temp, "customer");
    fs.mkdirSync(customer);
    fs.writeFileSync(
      path.join(customer, "package.json"),
      JSON.stringify({ name: "customer", private: true, type: "module" }),
    );
    step(`installing ${path.basename(packed)} in an empty project`);
    run(
      "npm",
      [
        "install",
        "--no-audit",
        "--no-fund",
        "--ignore-scripts",
        "--prefer-offline",
        ...beside.map((each) => `${each}@${devDependencies[each]}`),
        packed,
      ],
      customer,
    );

    const installed = path.join(customer, "node_modules", ...name.split("/"));
    const published = manifest(installed);
    const files = fs
      .readdirSync(installed, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) =>
        path
          .relative(installed, path.join(entry.parentPath, entry.name))
          .split(path.sep)
          .join("/"),
      );
    step(`published files: ${files.join(", ")}`);
    const own = ["package.json", "README.md", "LICENSE", "CHANGELOG.md"];
    for (const file of own)
      if (!files.includes(file)) problem(`${file} wasn't published`);
    const stray = files.filter(
      (file) => !file.startsWith("dist/") && !own.includes(file),
    );
    if (stray.length) problem(`these shouldn't be published: ${stray}`);
    for (const target of Object.values(published.exports).flatMap((entry) =>
      typeof entry === "string" ? entry : Object.values(entry),
    ))
      if (!files.includes(target.replace("./", "")))
        problem(`the exports name ${target}, which isn't there`);

    const tsPath = createRequire(path.join(packageDir, "package.json")).resolve(
      "typescript",
    );
    const ts = createRequire(tsPath)(tsPath);
    const program = readmeProgram(packageDir);
    fs.writeFileSync(path.join(customer, "readme.ts"), program);
    for (const [module, moduleResolution] of [
      ["esnext", "bundler"],
      ["nodenext", "nodenext"],
    ]) {
      step(`types of the README's program, as "${moduleResolution}"`);
      fs.writeFileSync(
        path.join(customer, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            target: "ES2022",
            lib: ["ES2023", "DOM", "DOM.Iterable"],
            types: [],
            module,
            moduleResolution,
            strict: true,
            noEmit: true,
          },
          include: ["readme.ts"],
        }),
      );
      run(
        process.execPath,
        [path.join(path.dirname(tsPath), "tsc.js"), "-p", "."],
        customer,
      );
    }

    step("running it");
    const { outputText } = ts.transpileModule(`${program}\n${after}`, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
      },
    });
    fs.writeFileSync(path.join(customer, "readme.mjs"), outputText);
    fs.writeFileSync(
      path.join(customer, "check.mjs"),
      `${before}\nawait import("./readme.mjs");\n`,
    );
    run(process.execPath, ["check.mjs"], customer);
    console.log(`smoke: ${name}@${published.version} works as published.`);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
