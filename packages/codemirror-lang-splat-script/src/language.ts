import { foldService, Language, LanguageSupport } from "@codemirror/language";

import { EDITING, foldOf } from "./editing";
import { ScriptParser, type ScriptReader } from "./parser";

/**
 * Splat Script with a game's own words, as a CodeMirror language: what
 * `createSplatScript` makes says which words there are.
 */
export function splatscriptLanguage(splat: ScriptReader): Language {
  return new Language(EDITING, new ScriptParser(splat), [], "splatscript");
}

/** The language, and everything that goes with it: an extension for an editor. */
export function splatscript(splat: ScriptReader): LanguageSupport {
  const language = splatscriptLanguage(splat);
  return new LanguageSupport(
    language,
    // Other languages can be in the same editor, so it asks whose line it is.
    foldService.of((state, lineStart) =>
      language.isActiveAt(state, lineStart) ? foldOf(state, lineStart) : null,
    ),
  );
}
