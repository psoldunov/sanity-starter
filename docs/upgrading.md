# Upgrading

This project sits on the leading edge of Next.js, React and Sanity, so upgrades
break things that no amount of recall predicts. This page records the procedure,
the breaking changes already hit and worked around, and the two version pins
that are deliberate.

## Image placeholders moved from blurhash to LQIP

**If you are upgrading an existing project with images already uploaded, read
this — the change does not backfill.**

`defineImage()` now asks Sanity for `metadata: ['lqip']` instead of
`['blurhash']`, and `SmartImage` uses that value directly as `next/image`'s
`blurDataURL`. LQIP is a base64 data URI that needs no decoding, so the
`blurhash-base64` dependency is gone.

Sanity writes image metadata **at upload time, from the schema settings in
force then**. Changing the array does not add metadata to assets already in the
dataset. So on an existing project:

- assets uploaded under `['blurhash']` have `metadata.blurHash` and **no**
  `metadata.lqip`;
- `SmartImage` reads only `lqip`, so those images render with no blur
  placeholder — they still load correctly, they just pop in;
- new uploads get LQIP and behave as documented.

To backfill, re-upload the affected assets — through the media library at
`/admin`, or with a script over `*[_type == "sanity.imageAsset" &&
!defined(metadata.lqip)]`. If you would rather not, set
`metadata: ['lqip', 'blurhash']` in
[`src/sanity/schema/constructors/defineImage.ts`](../src/sanity/schema/constructors/defineImage.ts)
and reinstate the decoder — but note that the array alone changes nothing for
assets already uploaded.

## `SmartImage` renamed `priority` to `preload`

Next 16 deprecated `priority` on `next/image` in favour of `preload`, and
**throws if both are set**. `SmartImageProps` therefore dropped `priority`
outright rather than keeping an alias that invites the error: a call site
passing it is now a type error naming exactly what to rename.

Preload one image per page — the LCP candidate. `HeroSection` preloads only
when it is the page's first section; the blog index preloads only the first
card of page one.

## The read token was renamed and must be rotated

**If you are upgrading an existing deployment, do this first.**

The Sanity read token used to be `NEXT_PUBLIC_SANITY_API_READ_TOKEN`. It is now
`SANITY_API_READ_TOKEN`, with no prefix.

The `NEXT_PUBLIC_` prefix made Next inline the token into the JavaScript bundle
every visitor downloads. Anyone who ever loaded the site could read it out of
their own browser's sources tab, and it is in every built bundle ever shipped.
Renaming the variable does not undo that.

Required steps:

1. **Rotate the token.** At **sanity.io/manage → Project → API → Tokens**,
   delete the old token and create a new one with the **Viewer** role.
2. **Rename the variable** to `SANITY_API_READ_TOKEN` everywhere it is set —
   `.env.local`, Vercel, your CI, any other host — with the *new* token's value.
3. **Delete the old variable.** Leaving `NEXT_PUBLIC_SANITY_API_READ_TOKEN`
   defined keeps inlining a value into the bundle.
4. Redeploy.

The token now lives in
[`src/sanity/env.server.ts`](../src/sanity/env.server.ts), which begins with
`import 'server-only'` — importing it from a Client Component is a build error
rather than a silent leak. Public values stay in
[`src/sanity/env.ts`](../src/sanity/env.ts). See
[configuration](./configuration.md).

For clarity on what is still sent to the browser: `next-sanity`'s `defineLive`
takes the same token as `browserToken`, and forwards it over its own
server-action plumbing when a draft-capable live connection is opened. That is a
runtime transfer on the preview path only — not an inline into every public
bundle — which is exactly why the token must be Viewer-scoped and nothing more.

## Breaking changes hit upgrading to `sanity@6` / `@sanity/cli@8` / `next-sanity@13`

Three real ones. Each is worked around in the repository already; they are
documented so you recognise them if you touch the relevant file.

### `Error: Schema file already exists`

**Symptom.** `bun run typegen` (or `bun dev`, or `bun run build`, both of which
run it) fails at the extract step:

```
Error: Schema file already exists
```

**Cause.** `sanity schema extract` now refuses to overwrite an existing
`schema.json`. Since typegen runs on every dev start and every build, the second
run always finds the file from the first.

**Fix.** The `--force` flag, already in the script
([`package.json`](../package.json)):

```json
"typegen:extract": "sanity schema extract --path=./schema.json --enforce-required-fields --force"
```

`schema.json` is a gitignored build artefact, so overwriting it is always
correct here.

### `Error: exports is not defined` during schema extraction

**Symptom.** `bun run typegen` fails while loading the Studio config:

```
Error: exports is not defined
```

**Cause.** The CLI loads `sanity.config.ts` inside a Vite SSR worker configured
with `ssr.noExternal: true`, which forces every dependency — CommonJS ones
included — through the ESM transform. Two transitive dependencies of
`@sanity/orderable-document-list@2` (`lexorank` and `@hello-pangea/dnd`) are
plain CJS with no `exports` map, so bundling them produces that error and schema
extraction fails.

**Fix.** The `vite` hook in [`sanity.cli.ts`](../sanity.cli.ts) puts both
packages back on `ssr.external`, which takes precedence over `ssr.noExternal`
and leaves them to Node's own CJS loader:

```ts
vite: (config) => ({
	...config,
	ssr: {
		...config.ssr,
		external: [
			...(Array.isArray(config.ssr?.external) ? config.ssr.external : []),
			'lexorank',
			'@hello-pangea/dnd',
		],
	},
}),
```

Only CLI commands read this config — the Next build bundles the embedded Studio
itself and is unaffected. Remove the hook once the upstream packages ship ESM
builds. If a *different* CJS dependency starts failing the same way, add it to
that array.

### Stega-branded types from `sanityFetch`

**Symptom.** After the upgrade, type errors on string fields that were fine
before — typically on a field typed as a literal union, such as a link's `rel`
or a section's `padding.top`:

```
Type 'StegaString<"noopener">' is not assignable to type '"noopener" | "noopener noreferrer"'.
```

**Cause.** `sanityFetch` now returns deep **stega-branded** types. In draft mode
strings may carry invisible click-to-edit characters, so every string property
comes back as `StegaString`. That is a template-literal subtype of `string`, so
ordinary string fields still flow through unchanged — but a *literal union* is
no longer assignable once branded.

**Fix.** Component prop types derive from the branded result rather than from
raw TypeGen output. [`src/types/index.ts`](../src/types/index.ts):

```ts
type Fetched<T> = StegaBranded<NonNullable<T>>;

type SectionUnion = Fetched<PAGE_QUERY_RESULT>['sections'][number];

export type SectionProps<T extends SectionUnion['_type']> = Extract<
	SectionUnion,
	{ _type: T }
>;
```

`SiteSettings`, `PostListItem` and `SectionBaseProps` are derived the same way.
Two consequences when you extend the types:

- Derive new prop types through `Fetched<T>`, not from the generated result
  directly.
- Where a hand-built value must also be accepted — `SmartLinkProps`, which takes
  `{ href: '/' }` for a logo as readily as a queried link — the type is written
  by hand with `rel` as a plain `string`, because the generated literal union
  does not survive branding.

Use `stegaClean()` (as `<Section>` does for `padding` and `id`) when a branded
string has to be compared against a literal at runtime.

## Breaking changes hit upgrading to `sanity@7`

### `FormField` moved to a lazy entry point

**Symptom.** `bun run typecheck` fails in the two Studio components that render
a `FormField`:

```
src/sanity/components/DestinationField.tsx(16,4): error TS2786: 'FormField' cannot be used as a JSX component.
  Its type 'Tombstone<"`FormField` moved from `sanity` to `sanity/_dangerously_use_private_internals_that_do_not_follow_semver/lazy`. ...">' is not a valid JSX element type.
```

**Cause.** Studio 7 no longer exports `FormField` from `sanity`. The name is
still there, typed as a `Tombstone`, so the import resolves and only the JSX
usage fails.

**Fix.** Import it from the new path, in
[`DestinationField.tsx`](../src/sanity/components/DestinationField.tsx) and
[`SectionIdInput.tsx`](../src/sanity/components/SectionIdInput.tsx):

```ts
import { FormField } from 'sanity/_dangerously_use_private_internals_that_do_not_follow_semver/lazy';
```

The path exists from Studio 6.27, so it works on both majors. Sanity's migration
guide suggests `props.renderDefault(props)` instead, but `DestinationField`
exists to drop the collapsible fieldset that `renderDefault` brings back.
Import from `/lazy` only in code Studio loads on demand, such as an input or
field component.

### One `@sanity/client`

`next-sanity@13.5.2` lists `@sanity/client@^7.28.0` as a dependency and
`^7.28.0 || ^8.11.0` as a peer. Sanity 7 and `@sanity/cli` 8 use client 8, so a
plain install gave `next-sanity` its own nested copy of 7.28. `sanity typegen`
augments the root `@sanity/client`, so every `sanityFetch` result typed as
`unknown` and `bun run typecheck` failed far from any file that had changed.

[`package.json`](../package.json) now forces one copy:

```json
"overrides": {
	"@sanity/client": "^8.18.0"
}
```

Check `find node_modules -path '*@sanity/client/package.json'` after an upgrade:
it should list a single file. Drop the override once `next-sanity` depends on
client 8 itself.

## TypeScript stays on 6.x, deliberately

[`package.json`](../package.json) pins `"typescript": "^6.0.3"`. Do not bump it
to 7 yet.

TypeScript 7 ships no programmatic API. The `plugins: [{ "name": "next" }]`
language-service plugin in [`tsconfig.json`](../tsconfig.json) depends on that
API, so under TS 7 it silently stops loading — no error, no warning — and you
lose Next's editor-side checks: Server/Client Component boundary diagnostics,
`'use client'` misuse, invalid metadata exports.

This is a decision to revisit at **TypeScript 7.1**, when the programmatic API is
expected to return. It is not an oversight. `bun run typecheck` (`tsc --noEmit`)
is unaffected either way; what is at stake is the editor experience.

## Dependency policy

Declare what you import. Several packages were previously only present as
hoisted transitive dependencies and are now direct dependencies, because the
source imports them by name: `sanity`, `styled-components`, `@sanity/ui`,
`@sanity/icons`, `@sanity/image-url`, `@sanity/asset-utils`, plus
`@portabletext/react` and `server-only`. Relying on hoisting is a bug waiting
for a package-manager change.

The reverse also applies — two packages were removed:

- **`jotai`**: zero atoms in the codebase, and its `Provider` wrapped `<html>`,
  putting the entire tree in a client boundary. If you need client state, add a
  store back deliberately and mount its provider as deep as it will go.
- **`react-icons`**: one glyph in use, replaced with inline SVG. Icons in the
  Studio come from `lucide-react` and `@sanity/icons`.

## Upgrade procedure

```bash
bun outdated                 # see what moved
bun update --latest <pkg>    # one package or one coherent group at a time
bun run typegen              # schema extraction breaks first and loudest
bun run check                # lint, typecheck, tests
bun run build                # the real gate
bun dev                      # click through /, /posts, /posts/<slug>, /admin
```

Notes:

- **Upgrade in groups, not all at once.** `next` + `react` + `react-dom`
  together; `sanity` + `@sanity/cli` + `next-sanity` together. A failure in a
  batch of twenty tells you nothing.
- **`bun run typegen` is the canary.** Schema extraction loads the Studio config
  through the Sanity CLI's own bundler, which is where CJS/ESM problems show up
  first.
- **Check the embedded Studio in a browser.** Type-checking does not exercise
  the Studio runtime; a broken plugin only shows up when `/admin` renders.
- **Consult current documentation before changing framework code.** Next 16,
  React 19 and recent Sanity releases are newer than most model training data.
  The repository has a hard rule about this in
  [`.agents/rules/docs.md`](../.agents/rules/docs.md), and `node_modules` is the
  final ground truth for the versions you actually installed.
- **Read the upstream upgrade guides**:
  [Next.js](https://nextjs.org/docs/app/guides/upgrading),
  [Sanity](https://www.sanity.io/docs), [React](https://react.dev/blog).

## Pinned on purpose

| Package | Pin | Why |
| --- | --- | --- |
| `typescript` | `^6.0.3` | TS 7 drops the programmatic API the `next` language-service plugin needs. Revisit at 7.1. |
| `bun` | `1.4.5` (in [`mise.toml`](../mise.toml)) | Reproducible toolchain across machines and CI. |
| `@biomejs/biome` | `2.6.10`, exact | Formatter output must not change under a patch bump and reformat unrelated files. |

Related: [configuration](./configuration.md) · [troubleshooting](./troubleshooting.md)
