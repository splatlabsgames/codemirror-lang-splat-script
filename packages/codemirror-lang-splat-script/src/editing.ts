/** What typing in a script does: notes, brackets, indents and folds. */
import {
  defineLanguageFacet,
  syntaxTree,
  type TreeIndentContext,
} from "@codemirror/language";
import type { EditorState } from "@codemirror/state";

/** What CodeMirror's own extensions ask a language. */
export const EDITING = defineLanguageFacet({
  commentTokens: { line: "#" },
  // No "'" and no "(": a script has words like "don't" in it.
  closeBrackets: { brackets: ["{", "[", '"'] },
  indentOnInput: /^\s*(?:end|else|\]|\}\})$/,
  // A word can be "@coins", "don't" or "rat-king".
  wordChars: "@'-",
});

/** A line with more of its block under it. */
const OPENS =
  /^\s*(?:when|whenever|every|after|before|if|else|repeat|learn|secret\s+learn)\b|(?:\[|\{\{)\s*$/;
/** A line that is as far in as the one that opened its block. */
const CLOSES = /^\s*(?:(?:end|else)\b|\]|\}\})/;

/** How many columns in a line starts. */
function columnsIn(text: string, tabSize: number): number {
  let columns = 0;
  for (const letter of text)
    if (letter === " ") columns++;
    else if (letter === "\t") columns += tabSize - (columns % tabSize);
    else break;
  return columns;
}

/** Whether what starts here is words in quotes, or a note: not code. */
function isWords(state: EditorState, at: number): boolean {
  const { name } = syntaxTree(state).resolveInner(at, 1);
  return name === "Text" || name === "Comment";
}

/** How far in a line goes: by the line before it, and what it is itself. */
export function indentOf(context: TreeIndentContext): number {
  const { state, pos, unit } = context;
  const own = context.lineAt(pos, 1);
  const start = context.lineAt(pos, -1);
  // Enter in the middle of a line: what was before it is the line before.
  let { text, from } = start;
  if (own.from === from && own.text === text) text = "";
  while (!text.trim()) {
    const { number } = state.doc.lineAt(from);
    if (number === 1) return 0;
    ({ text, from } = state.doc.line(number - 1));
  }
  const columns = columnsIn(text, state.tabSize);
  const first = from + text.search(/\S/);
  const opens = OPENS.test(text) && !isWords(state, first);
  return Math.max(
    0,
    columns + (opens ? unit : 0) - (CLOSES.test(own.text) ? unit : 0),
  );
}

/** The lines under a line that are further in than it is. */
export function foldOf(state: EditorState, lineStart: number) {
  const line = state.doc.lineAt(lineStart);
  if (!line.text.trim()) return null;
  const columns = columnsIn(line.text, state.tabSize);
  let to = line.to;
  for (let number = line.number + 1; number <= state.doc.lines; number++) {
    const next = state.doc.line(number);
    if (!next.text.trim()) continue;
    if (columnsIn(next.text, state.tabSize) <= columns) break;
    to = next.to;
  }
  return to > line.to ? { from: line.to, to } : null;
}
