import type { SplatScript } from "@splatlabsgames/splat-script";
import { languageDataProp, indentNodeProp } from "@codemirror/language";
import {
  type Input,
  NodeSet,
  NodeType,
  Parser,
  type PartialParse,
  Tree,
  type TreeFragment,
} from "@lezer/common";
import { styleTags } from "@lezer/highlight";

import { EDITING, indentOf } from "./editing";
import { COLORED_ROLES, nodeNameOf, tagsOf } from "./tags";

/** What reads a script: what `createSplatScript` makes. */
export type ScriptReader = Pick<SplatScript, "roles">;

const SCRIPT = NodeType.define({
  id: 0,
  name: "Script",
  top: true,
  props: [[languageDataProp, EDITING]],
});

const NODES = new NodeSet([
  SCRIPT,
  ...COLORED_ROLES.map((role, index) =>
    NodeType.define({ id: index + 1, name: nodeNameOf(role) }),
  ),
]).extend(
  styleTags(
    Object.fromEntries(
      COLORED_ROLES.map((role) => [nodeNameOf(role), tagsOf(role)]),
    ),
  ),
  indentNodeProp.add({ Script: indentOf }),
);

const TYPES: ReadonlyMap<string, NodeType> = new Map(
  COLORED_ROLES.map((role, index) => [role, NODES.types[index + 1]!]),
);

type Ranges = readonly { from: number; to: number }[];

/**
 * Reads a script with Splat Script's own reader, so the editor shows what the
 * language means. Letters beside each other that are the same part make a node.
 */
export class ScriptParser extends Parser {
  constructor(private readonly reader: ScriptReader) {
    super();
  }

  createParse(
    input: Input,
    _fragments: readonly TreeFragment[],
    ranges: Ranges,
  ): PartialParse {
    return {
      parsedPos: ranges[0]?.from ?? 0,
      // A script is read in one go, and all of it: a line can depend on any
      // line before it.
      stoppedAt: null,
      stopAt() {},
      advance: () => this.read(input, ranges),
    };
  }

  private read(input: Input, ranges: Ranges): Tree {
    const start = ranges[0]?.from ?? 0;
    const end = ranges.at(-1)?.to ?? start;
    const source = ranges.map(({ from, to }) => input.read(from, to)).join("");
    const placeOf = places(ranges);
    const nodes: Tree[] = [];
    const positions: number[] = [];
    const read = this.reader.roles(source);
    let lineStart = 0;
    source.split("\n").forEach((line, index) => {
      // By the line's own length: the reader can say more for an empty line
      // in a list that isn't closed yet.
      const roles = read[index] ?? [];
      let first = 0;
      for (let at = 1; at <= line.length; at++) {
        if (at < line.length && roles[at] === roles[first]) continue;
        // Plain text has no node, and nor has a part that is newer than this.
        const type = TYPES.get(roles[first] ?? "plain");
        if (type) {
          const from = placeOf(lineStart + first);
          const to = placeOf(lineStart + at - 1) + 1;
          nodes.push(new Tree(type, [], [], to - from));
          positions.push(from - start);
        }
        first = at;
      }
      lineStart += line.length + 1;
    });
    return new Tree(NODES.types[0]!, nodes, positions, end - start).balance();
  }
}

/**
 * Where a letter of the script is in the document. They differ for a script in
 * another language, such as one in a quote in Markdown, which leaves out the
 * ">" before each line. Ask from the first letter to the last.
 */
function places(ranges: Ranges): (at: number) => number {
  let range = 0;
  /** How many letters of the script are before this range. */
  let before = 0;
  return (at) => {
    for (; range < ranges.length - 1; range++) {
      const { from, to } = ranges[range]!;
      if (at - before < to - from) break;
      before += to - from;
    }
    return ranges[range]!.from + at - before;
  };
}
