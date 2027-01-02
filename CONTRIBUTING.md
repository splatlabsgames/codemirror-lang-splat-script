# Contributing

## Setup

You need Node 22.12 or newer. `corepack enable` gets you the right pnpm.

```bash
pnpm install
pnpm example  # shows an editor to type in, and again after each change
pnpm check    # format, lint, types, tests, and the package as it is published
```

## Good to know

- **The language says what a word is.** This package asks Splat Script's `roles`
  and has no words or patterns of its own for colors. A wrong color is fixed in
  [splatscript-language](https://github.com/splatlabsgames/splatscript-language).
- **An app has one parser.** The app makes its Splat Script and hands it over, so
  `src` imports only types from `@splatscript/language`. Lint checks it.
- **It works with a range of versions.** The tests run with the newest Splat
  Script and with the oldest that `peerDependencies` allows, which is
  `splat-script-oldest` in `devDependencies`. Change the two together.
- **Typing does what the VS Code extension does.** The indents, brackets and folds
  in `src/editing.ts` follow its `language-configuration.json`.
- **READMEs run.** The `ts` blocks of the package's README are one program, which
  `pnpm smoke` runs against the package as published.
- **Changes are noted.** Add a line under `## Unreleased` in
  `packages/codemirror-lang-splat-script/CHANGELOG.md`.

## When the language changes

New words need nothing here: they come with the app's own Splat Script. A new
_kind_ of part, in `ScriptPartRole`, does. It shows as plain text until it has a
tag in `src/tags.ts` and a line in the README's table. The types fail until it
does, once `@splatscript/language` is raised in `devDependencies`.

## Releasing

For maintainers. Releases are made on GitHub:

1. Check that the changelog has notes under `## Unreleased`.
2. Go to **Actions**, then **Publish to npm**, then **Run workflow**.
3. Pick `patch`, `minor` or `major`. While the version starts with `0.`, use
   `minor` for a breaking change. `major` makes it 1.0.0.

To see what would happen first, tick **Dry run**.

If publishing fails after the version was committed, use **Re-run failed
jobs**. It publishes the same version, without raising it again.

npm trusts this repository's `publish.yml` workflow, so there is no token to
look after. If that file is renamed, change its name in the package's settings
on npm too.

### Publishing by hand

From an up-to-date `main`, signed in with `npm login`:

```bash
node scripts/release.mjs --bump patch
pnpm check
git commit -am "Release 0.1.1"
git tag v0.1.1
git push origin main v0.1.1
cd packages/codemirror-lang-splat-script
pnpm publish
```

The first line raises the version and dates the changelog. Use the version it
prints in the commit and the tag. `pnpm publish --dry-run` shows what would be
sent.

Use `pnpm publish`, not `npm publish`. In this repository the package points at
its TypeScript source. pnpm points it at the built `dist` folder, and npm
doesn't, so what npm sends can't be used.
