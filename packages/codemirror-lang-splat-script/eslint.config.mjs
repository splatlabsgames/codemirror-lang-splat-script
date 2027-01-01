import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const config = [
  { ignores: ["**/dist/**"] },
  ...nextTs,
  prettier,
  {
    // The app makes the Splat Script it edits, and hands it over. Loading the
    // parser here would give a page two of them.
    files: ["src/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@splatlabsgames/splat-script",
              message: "Import only its types.",
              allowTypeImports: true,
            },
          ],
          patterns: [
            { group: ["node:*"], message: "The language runs in a browser." },
          ],
        },
      ],
    },
  },
];

export default config;
