import type { ScriptPartRole } from "@splatlabsgames/splat-script";
import { Tag, tags as t } from "@lezer/highlight";

/** A part of a script that gets a color: every role but plain text. */
export type ColoredRole = Exclude<ScriptPartRole, "plain">;

/** What CodeMirror's themes know each part by. */
const STANDARD: Readonly<Record<ColoredRole, Tag>> = {
  event: t.controlKeyword,
  block: t.controlKeyword,
  loop: t.controlKeyword,
  learn: t.definitionKeyword,
  step: t.function(t.variableName),
  mode: t.function(t.variableName),
  look: t.function(t.variableName),
  remember: t.function(t.variableName),
  unknown: t.function(t.variableName),
  function: t.function(t.variableName),
  set: t.definitionOperator,
  compare: t.operatorKeyword,
  comparison: t.compareOperator,
  join: t.operatorKeyword,
  option: t.modifier,
  adverb: t.modifier,
  who: t.self,
  variable: t.special(t.variableName),
  property: t.propertyName,
  number: t.number,
  text: t.string,
  id: t.labelName,
  comment: t.lineComment,
  log: t.comment,
};

export const COLORED_ROLES = Object.keys(STANDARD) as ColoredRole[];

/**
 * A tag of Splat Script's own for each part, for a theme that wants to tell a
 * mode ("patrol") from a step ("jump"). Each part has its standard tag too, so
 * a theme that doesn't know these still colors it.
 */
export const splatscriptTags = Object.fromEntries(
  COLORED_ROLES.map((role) => [role, Tag.define(`splatscript-${role}`)]),
) as Readonly<Record<ColoredRole, Tag>>;

/** Both of a part's tags. */
export const tagsOf = (role: ColoredRole): readonly Tag[] => [
  STANDARD[role],
  splatscriptTags[role],
];

/** The name of a part's node in the syntax tree: "Event", "Variable". */
export const nodeNameOf = (role: ColoredRole): string =>
  role[0]!.toUpperCase() + role.slice(1);
