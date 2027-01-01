/** The same script in two editors, to type in. */
import { oneDark } from "@codemirror/theme-one-dark";
import { basicSetup, EditorView } from "codemirror";
import { SPLAT_LABS } from "@splatlabsgames/splat-labs-vocabulary";
import { createSplatScript } from "@splatlabsgames/splat-script";

import { splatscript } from "../src";

const splat = createSplatScript(SPLAT_LABS);

const SCRIPT = `# The guard by the gate
when I start
  @count = 0
  my size = 2 blocks slowly
  patrol
end

when I see the {Hero} within 5 blocks
  if my health < 50 and @count >= 3
    say "Stop, @name!"
  else
    jump right 3 blocks
  end
  chase the {Hero} for 2 seconds
  repeat 3 times
    dance with @count
  end
end

learn to dance with @times
  @count = @count + @times
  turn around
end
`;

for (const [id, theme] of [
  ["light", []],
  ["dark", oneDark],
] as const)
  new EditorView({
    doc: SCRIPT,
    extensions: [
      basicSetup,
      splatscript(splat),
      theme,
      EditorView.contentAttributes.of({ "aria-label": `A script, ${id}` }),
    ],
    parent: document.getElementById(id)!,
  });
