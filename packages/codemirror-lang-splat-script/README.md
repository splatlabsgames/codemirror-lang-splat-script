# Splat Script for CodeMirror

[Splat Script](https://splatscript.com) language support for the
[CodeMirror 6](https://codemirror.net) code editor: colors, indents, notes,
brackets and folding.

Splat Script is a scripting language for games that reads like plain English.
It comes from [Splat Labs](https://splatlabs.games), where kids use it to tell
the characters in their games what to do.

![A guard's script in the editor, in a light and a dark theme](https://raw.githubusercontent.com/splatlabsgames/codemirror-lang-splat-script/main/packages/codemirror-lang-splat-script/images/example.png)

## Install

```bash
npm install @splatlabsgames/codemirror-lang-splat-script @splatlabsgames/splat-script codemirror
```

## Use

Make your game's Splat Script, and give it to `splatscript`. What comes back is
an extension for the editor.

```ts
import { basicSetup, EditorView } from "codemirror";
import { createSplatScript } from "@splatlabsgames/splat-script";
import { splatscript } from "@splatlabsgames/codemirror-lang-splat-script";

const splat = createSplatScript({
  name: "my-game",
  words: [
    {
      id: "say",
      kind: "step",
      patterns: ["say {text}"],
      example: 'say "Hello!"',
      help: "Say something.",
    },
  ],
});

const view = new EditorView({
  doc: 'when I start\n  say "Hello, @name!"\nend\n',
  extensions: [basicSetup, splatscript(splat)],
  parent: document.body,
});
```

The words are your game's
[vocabulary](https://www.npmjs.com/package/@splatlabsgames/splat-script). For
the words of the Splat Labs games, use
[`@splatlabsgames/splat-labs-vocabulary`](https://www.npmjs.com/package/@splatlabsgames/splat-labs-vocabulary):

```js
const splat = createSplatScript(SPLAT_LABS);
```

## Colors

Any CodeMirror theme works. To tell apart what a theme colors the same, such as
a step (`jump`) and a mode (`patrol`), use Splat Script's own tags:

```ts
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { splatscriptTags } from "@splatlabsgames/codemirror-lang-splat-script";

const colors = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: "#7a2fb5" },
    { tag: splatscriptTags.step, color: "#1f55a8" },
    { tag: splatscriptTags.mode, color: "#14532d" },
  ]),
);
```

| Tag                | What it is                                   | The standard tag it has too |
| ------------------ | -------------------------------------------- | --------------------------- |
| `event`            | What starts a rule: `when`, `every`          | `controlKeyword`            |
| `block`            | `if`, `else`, `end`                          | `controlKeyword`            |
| `loop`             | `repeat`, and its `end`                      | `controlKeyword`            |
| `learn`            | What makes a function: `learn to`            | `definitionKeyword`         |
| `step`             | A step: `jump`, `say`                        | `function(variableName)`    |
| `mode`             | A step that keeps going: `patrol`            | `function(variableName)`    |
| `look`             | A step that changes a thing: `raise 1 block` | `function(variableName)`    |
| `remember`         | A step that remembers something              | `function(variableName)`    |
| `function`         | A function, the script's own or not          | `function(variableName)`    |
| `unknown`          | A step nothing knows                         | `function(variableName)`    |
| `set`              | `=`                                          | `definitionOperator`        |
| `comparison`       | `==`, `<`, `>=`                              | `compareOperator`           |
| `compare`, `join`  | `is`, `not`, and `and`, `or`                 | `operatorKeyword`           |
| `option`, `adverb` | What follows a step: `for`, `slowly`         | `modifier`                  |
| `who`              | The script's owner: `my`, `I`                | `self`                      |
| `variable`         | A `@variable`, in quotes too                 | `special(variableName)`     |
| `property`         | The `health` of `my health`                  | `propertyName`              |
| `number`           | A number with its unit, `yes`, `no`          | `number`                    |
| `text`             | Words in quotes                              | `string`                    |
| `id`               | The `{ID}` of a thing                        | `labelName`                 |
| `comment`          | A `#` note                                   | `lineComment`               |
| `log`              | `log`, for the script's writer               | `comment`                   |

## Good to know

- **It is the parser's own reading.** The package asks the Splat Script you give
  it what each word is, so the colors are always what the language means. It has
  no parser of its own inside.
- **With a game that has a window**, turn that feature on and the window's words
  are colored: `createSplatScript(vocabulary, { features: ["window"] })`.
- **`splatscriptLanguage(splat)`** is the language alone, without folding, for a
  language that has scripts in it.
- **It reads the whole script after each change.** At 500 lines, the most that
  Splat Script takes unless a game says otherwise, that is about 5 milliseconds.
  Typing in one of several thousand lines is slow.
- **It doesn't check scripts.** For problems to underline, use
  [`parse`](https://www.npmjs.com/package/@splatlabsgames/splat-script) and
  `@codemirror/lint`.

Something has the wrong color? Tell us in the
[issues](https://github.com/splatlabsgames/codemirror-lang-splat-script/issues),
with the line it is on.

## License

MIT
