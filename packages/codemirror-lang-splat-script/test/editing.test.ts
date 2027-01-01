import "./support/page";

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import {
  closeBrackets,
  closeBracketsKeymap,
  insertBracket,
} from "@codemirror/autocomplete";
import {
  insertNewlineAndIndent,
  selectAll,
  toggleComment,
} from "@codemirror/commands";
import {
  ensureSyntaxTree,
  foldable,
  getIndentation,
  indentOnInput,
} from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { SPLAT_LABS } from "@splatlabsgames/splat-labs-vocabulary";
import {
  createSplatScript,
  SCRIPT_FEATURES,
} from "@splatlabsgames/splat-script";

import { splatscript } from "../src";
import { TOUR } from "./support/scripts";

const splat = createSplatScript(SPLAT_LABS, { features: SCRIPT_FEATURES });

/** A text, with "|" where the cursor is. */
function open(marked: string): EditorView {
  const at = marked.indexOf("|");
  const view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc: marked.replace("|", ""),
      selection: { anchor: Math.max(0, at) },
      extensions: [splatscript(splat), indentOnInput(), closeBrackets()],
    }),
  });
  ensureSyntaxTree(view.state, view.state.doc.length, 5000);
  views.push(view);
  return view;
}
const views: EditorView[] = [];
afterEach(() => views.splice(0).forEach((view) => view.destroy()));

/** The text with "|" at the cursor, as `open` takes it. */
function marked({ state }: EditorView): string {
  const { head } = state.selection.main;
  return `${state.sliceDoc(0, head)}|${state.sliceDoc(head)}`;
}

/** Types as a keyboard does, a letter at a time. */
function type(view: EditorView, words: string) {
  for (const letter of words) {
    if (letter === "\n") {
      insertNewlineAndIndent(view);
      continue;
    }
    const closed = insertBracket(view.state, letter);
    const { from, to } = view.state.selection.main;
    view.dispatch(
      closed ?? {
        changes: { from, to, insert: letter },
        selection: { anchor: from + 1 },
        userEvent: "input.type",
      },
    );
  }
}

test("a line goes in under one that opens a block, and back out", () => {
  const view = open("|");
  type(view, "when I start\nif @a == 1\njump\nelse if @a == 2\npatrol\nelse\n");
  type(view, "jump\nend\nrepeat 3 times\njump\nend\nend\nlearn to dance\njump");
  type(view, "\nend");
  assert.equal(
    marked(view),
    `when I start
  if @a == 1
    jump
  else if @a == 2
    patrol
  else
    jump
  end
  repeat 3 times
    jump
  end
end
learn to dance
  jump
end|`,
  );
});

test("every line of a tidy script is where it would be put", () => {
  const { state } = open(TOUR);
  for (let number = 1; number <= state.doc.lines; number++) {
    const line = state.doc.line(number);
    if (!line.text.trim()) continue;
    assert.equal(
      getIndentation(state, line.from),
      line.text.search(/\S/),
      `line ${number}: ${line.text}`,
    );
  }
});

test("a list and a record go in and out too", () => {
  const { state } = open(`@pets = [
  "Rex",
  {{
    name: "Tom"
  }}
]
jump`);
  const columns = [1, 2, 3, 4, 5, 6, 7].map((number) =>
    getIndentation(state, state.doc.line(number).from),
  );
  assert.deepEqual(columns, [0, 2, 2, 4, 2, 0, 0]);
});

test("a word in quotes or in a note opens nothing", () => {
  const view = open('@story = """\nwhen I was young|');
  type(view, "\n");
  assert.equal(marked(view), '@story = """\nwhen I was young\n|');
  const note = open("# every [|");
  type(note, "\n");
  assert.equal(marked(note), "# every [\n|");
});

test("Enter in the middle of a line takes the rest along", () => {
  const view = open("when I start| jump\nend");
  type(view, "\n");
  assert.equal(marked(view), "when I start\n  |jump\nend");
  const top = open("|jump");
  type(top, "\n");
  assert.equal(marked(top), "\n|jump");
});

test("the comment key adds and removes a #", () => {
  const view = open("when I start\n  jump\nend");
  selectAll(view);
  toggleComment(view);
  assert.equal(view.state.doc.toString(), "# when I start\n#   jump\n# end");
  toggleComment(view);
  assert.equal(view.state.doc.toString(), "when I start\n  jump\nend");
});

test("quotes and brackets close, and an apostrophe doesn't", () => {
  const view = open("say |");
  type(view, "\"don't");
  assert.equal(marked(view), 'say "don\'t|"');
  const list = open("@a = |");
  type(list, "[");
  assert.equal(marked(list), "@a = [|]");
  assert.ok(closeBracketsKeymap.length);
});

test("a block folds down to its end", () => {
  const { state } = open(`when I start

  if @a == 1
    jump

  end
end

jump`);
  const folded = (number: number) => {
    const { from, to } = state.doc.line(number);
    const range = foldable(state, from, to);
    return range && state.sliceDoc(range.from, range.to);
  };
  assert.equal(folded(1), "\n\n  if @a == 1\n    jump\n\n  end");
  assert.equal(folded(3), "\n    jump");
  for (const number of [2, 4, 7, 9]) assert.equal(folded(number), null);
});

test("a double-click takes all of a word", () => {
  const { state } = open("give @my_coins to rat-king, don't");
  const wordAt = (at: number) => {
    const word = state.wordAt(at)!;
    return state.sliceDoc(word.from, word.to);
  };
  assert.equal(wordAt(7), "@my_coins");
  assert.equal(wordAt(20), "rat-king");
  assert.equal(wordAt(30), "don't");
});
