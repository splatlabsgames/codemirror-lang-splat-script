import assert from "node:assert/strict";
import { test } from "node:test";

import {
  defaultHighlightStyle,
  ensureSyntaxTree,
  LanguageSupport,
} from "@codemirror/language";
import { oneDarkHighlightStyle } from "@codemirror/theme-one-dark";
import { EditorState } from "@codemirror/state";
import type { Tree } from "@lezer/common";
import { highlightTree, tagHighlighter, tags } from "@lezer/highlight";
import { SPLAT_LABS } from "@splatlabsgames/splat-labs-vocabulary";
import {
  createSplatScript,
  defineVocabulary,
  SCRIPT_FEATURES,
} from "@splatlabsgames/splat-script";
import { createSplatScript as createOldest } from "splat-script-oldest";

import {
  splatscript,
  splatscriptLanguage,
  splatscriptTags,
  type ScriptReader,
} from "../src";
import { COLORED_ROLES, nodeNameOf } from "../src/tags";
import { SCRIPTS, TOUR } from "./support/scripts";

const splat = createSplatScript(SPLAT_LABS, { features: SCRIPT_FEATURES });
/** The oldest Splat Script that the package says it works with. */
const oldest = createOldest({ name: "oldest" });

const BY_NODE = new Map<string, string>(
  COLORED_ROLES.map((role) => [nodeNameOf(role), role]),
);

/** The role of each letter of a text, by the tree's nodes. */
function rolesIn(tree: Tree, length: number): string[] {
  const roles = new Array<string>(length).fill("plain");
  tree.iterate({
    enter({ name, from, to }) {
      const role = BY_NODE.get(name);
      if (role) roles.fill(role, from, to);
    },
  });
  return roles;
}

/** The same, by Splat Script itself. A line's end is plain. */
function rolesBy(reader: ScriptReader, source: string): string[] {
  const roles = reader.roles(source);
  return source
    .split("\n")
    .flatMap((line, at) => [
      ...(at ? ["plain"] : []),
      ...roles[at]!.slice(0, line.length),
    ]);
}

const treeOf = (state: EditorState) =>
  ensureSyntaxTree(state, state.doc.length, 5000)!;

test("every letter is what Splat Script says it is", () => {
  for (const reader of [splat, oldest])
    for (const script of SCRIPTS) {
      const tree = splatscriptLanguage(reader).parser.parse(script);
      assert.equal(tree.length, script.length);
      assert.deepEqual(
        rolesIn(tree, script.length),
        rolesBy(reader, script),
        script,
      );
    }
});

test("the tour shows nearly every part, so the tests do too", () => {
  const shown = new Set(rolesBy(splat, TOUR));
  const missing = COLORED_ROLES.filter((role) => !shown.has(role));
  // Only asked for by one who says which functions there are.
  assert.deepEqual(missing, ["unknown"]);
});

test("a list that isn't closed yet moves nothing after it", () => {
  const source = "@a = [\n\n\nwhen I start";
  const tree = splatscriptLanguage(splat).parser.parse(source);
  const words: string[] = [];
  tree.iterate({
    enter({ type, name, from, to }) {
      if (!type.isTop && name) words.push(source.slice(from, to));
    },
  });
  assert.ok(
    words.every((word) => word === word.trim()),
    String(words),
  );
  assert.equal(tree.length, source.length);
});

test("a script stays right as it is changed", () => {
  let state = EditorState.create({ doc: TOUR, extensions: splatscript(splat) });
  // The same "random" places each time.
  let seed = 7;
  const next = (below: number) =>
    (seed = (seed * 48271) % 2147483647) % Math.max(1, below);
  const pieces = ['"', '"""', "\n", "end\n", "# ", "{{", "]", "@a = 1\n", "x"];
  for (let round = 0; round < 300; round++) {
    const from = next(state.doc.length);
    const to = Math.min(state.doc.length, from + next(6));
    const insert = pieces[next(pieces.length)]!;
    state = state.update({ changes: { from, to, insert } }).state;
    const source = state.doc.toString();
    assert.deepEqual(
      rolesIn(treeOf(state), source.length),
      rolesBy(splat, source),
    );
  }
});

test("lines that end as Windows ends them are the same", () => {
  const extensions = splatscript(splat);
  const unix = EditorState.create({ doc: TOUR, extensions });
  const windows = EditorState.create({
    doc: TOUR.replaceAll("\n", "\r\n"),
    extensions,
  });
  assert.equal(windows.doc.toString(), TOUR);
  assert.equal(String(treeOf(windows)), String(treeOf(unix)));
});

test("a part that is newer than this package is plain", () => {
  const newer = {
    roles: () => [["sparkle", "sparkle", "step"]],
  } as unknown as ScriptReader;
  const tree = splatscriptLanguage(newer).parser.parse("abc");
  assert.deepEqual(rolesIn(tree, 3), ["plain", "plain", "step"]);
});

test("a game's own words are known", () => {
  const robots = createSplatScript(
    defineVocabulary({
      name: "robots",
      words: [
        {
          id: "recharge",
          kind: "mode",
          patterns: ["recharge"],
          example: "recharge",
          help: "Go and charge.",
        },
      ],
    }),
  );
  const nameIn = (reader: ScriptReader) =>
    splatscriptLanguage(reader).parser.parse("recharge").resolveInner(0, 1)
      .name;
  assert.equal(nameIn(robots), "Mode");
  assert.equal(nameIn(splat), "Function");
});

/** What a theme's classes are on: [words, classes]. */
function painted(source: string, theme: Parameters<typeof highlightTree>[1]) {
  const tree = splatscriptLanguage(splat).parser.parse(source);
  const all: [string, string][] = [];
  highlightTree(tree, theme, (from, to, classes) =>
    all.push([source.slice(from, to), classes]),
  );
  return all;
}

test("a theme that knows CodeMirror's tags colors a script", () => {
  const theme = tagHighlighter([
    { tag: tags.keyword, class: "keyword" },
    { tag: tags.function(tags.variableName), class: "call" },
    { tag: tags.variableName, class: "name" },
    { tag: tags.string, class: "string" },
    { tag: tags.number, class: "number" },
    { tag: tags.comment, class: "comment" },
  ]);
  assert.deepEqual(painted('if @a == 5\n  say "hi" # x\nend', theme), [
    ["if", "keyword"],
    ["@a", "name"],
    ["5", "number"],
    ["say", "call"],
    ['"hi"', "string"],
    ["# x", "comment"],
    ["end", "keyword"],
  ]);
});

test("and CodeMirror's own two themes do", () => {
  for (const theme of [defaultHighlightStyle, oneDarkHighlightStyle]) {
    const words = new Set(painted(TOUR, theme).map(([word]) => word));
    for (const word of ["when", "if", "@count", "50", "# a note"])
      assert.ok(words.has(word), word);
  }
});

test("a theme that knows Splat Script's tags can say more", () => {
  const theme = tagHighlighter([
    { tag: tags.function(tags.variableName), class: "call" },
    { tag: splatscriptTags.mode, class: "mode" },
  ]);
  assert.deepEqual(painted("patrol\njump", theme), [
    ["patrol", "call mode"],
    ["jump", "call"],
  ]);
});

test("a script in another language has its colors in the right place", () => {
  const source = '> when I start\n>   say "hi"\n> end\n';
  const script = splatscriptLanguage(splat).parser;
  // All of it but the "> " before each line.
  const ranges: { from: number; to: number }[] = [];
  for (let from = 0; from < source.length;) {
    const to = source.indexOf("\n", from) + 1;
    ranges.push({ from: from + 2, to });
    from = to;
  }
  const tree = script.parse(source, undefined, ranges);
  const words: string[] = [];
  tree.iterate({
    enter({ type, name, from, to }) {
      if (!type.isTop && name) words.push(source.slice(from + 2, to + 2));
    },
  });
  assert.deepEqual(words, ["when", "I", "start", "say", '"hi"', "end"]);
});

test("it is an extension, and its language is called splatscript", () => {
  const support = splatscript(splat);
  assert.ok(support instanceof LanguageSupport);
  assert.equal(support.language.name, "splatscript");
});
