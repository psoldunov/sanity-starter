# Content model

Five document types: `settings`, `page`, `blogPage`, `post` and `redirect`. Each
section below gives the editor's view first, then what the developer needs to know.

Schema source lives in `src/sanity/schema/documents/`. The Studio structure —
Settings, then Pages and Redirects, then Blog (its own Settings, and Posts) — is defined in
[`sanity.config.ts`](../sanity.config.ts).

## Settings (singleton)

[`src/sanity/schema/documents/base/settings.ts`](../src/sanity/schema/documents/base/settings.ts)

Site-wide configuration. Exactly one exists; it cannot be created, duplicated or
deleted, only edited and published.

| Field | Group | Type | Required | Purpose |
| --- | --- | --- | --- | --- |
| `siteName` | General | string | Yes | Used in `<title>` templates, as the Open Graph site name, and as the brand text in the header. |
| `siteDescription` | General | text | Yes | Default meta description, inherited by any page that does not set its own. |
| `socialLinks` | General | array of URLs | No | The organization's profiles on other sites. Not shown on the page; the JSON-LD lists them as `sameAs`. |
| `headerMenu` | Navigation | array of `linkWithLabel` | Yes | Main navigation. |
| `footerNav` | Navigation | array of columns | No | Each column has a `heading` and at least one `linkWithLabel`. |
| `siteOgImage` | SEO | image | Yes | Default social sharing image for every page and post that does not override it. |

**Developer notes.** Settings have no logo field. A site's logo is part of its design, so it
goes in [`src/components/layout/Header.tsx`](../src/components/layout/Header.tsx), in place of
the site name.

Read through `getSettings()` /
`getSettingsForMetadata()` ([`src/sanity/lib/fetchers.ts`](../src/sanity/lib/fetchers.ts)),
both `React.cache()`-wrapped because the site layout and `generateMetadata` both
need them. `SITE_SETTINGS_QUERY` projects link destinations with
`INTERNAL_DESTINATION_PROJECTION`; the menu types are exported as `NavLinkItem`
and `FooterNavColumn` from
[`src/types/index.ts`](../src/types/index.ts).

Being a singleton is enforced in `sanity.config.ts`: `settings` and `blogPage` are in
`singletonTypes`, their create templates are filtered out, and only `publish`,
`discardChanges` and `restore` survive as document actions.

## Page

[`src/sanity/schema/documents/base/page.ts`](../src/sanity/schema/documents/base/page.ts)

A page-builder page. Everything the catch-all route `/[[...slug]]` serves is a
`page`.

| Field | Group | Type | Required | Purpose |
| --- | --- | --- | --- | --- |
| `title` | General | string | No | Internal label and metadata fallback. |
| `route` | General | slug | Yes, validated | The URL, written with a leading slash: `/`, `/about`, `/about/team`. A page without one has no URL, so links to it would render as `#`. |
| `sections` | Content | array of section objects | Yes, min 1 | The page body. Every registered section type is offered here. |
| `metaTitle` | SEO | string | No | Overrides `title` in search results. |
| `metaDescription` | SEO | text | No | Overrides the site description. |
| `ogImage` | SEO | image | No | Overrides `settings.siteOgImage`. |
| `noIndex` | SEO | boolean | Yes | Keeps the page out of search indexes. Defaults to `false`. |
| `geo` | AI & LLMs | `geo` object | No | How AI agents see the page: its listing in `/llms.txt`, a summary for agents, and its schema.org page type. Hidden while `noIndex` is on. See [the LLM layer](./llm.md#controls-for-editors). |
| `orderRank` | — | hidden | — | Drag-to-order position in the Studio list. |

**Route rules**, enforced by `validatePageRoute` in
[`src/sanity/lib/validations.ts`](../src/sanity/lib/validations.ts):

- must start with `/`
- must not end with `/`, except the home route itself — a stored `/work/`
  matches no request path and silently does nothing
- no spaces or tabs
- no uppercase letters
- must not begin with a protected prefix — `/api`, `/admin`, or any linkable
  document base path such as `/posts`. The message names the prefix that
  clashed.

**`noIndex` keeps a page out of search and away from AI agents.**
`generateMetadata` emits `robots: { index: false, follow: false }`, the tag that
actually keeps a page out of an index. `robots.txt` deliberately does not list
the page: a `Disallow` would stop crawlers fetching it, so they would never read
that tag. `noIndex` pages are also left out of `sitemap.xml`, and get no
markdown and no `/llms.txt` entry.

**Developer notes.** `PAGE_QUERY` fetches one page plus its section tree;
`PAGE_ROUTES_QUERY` feeds `generateStaticParams`; `LLM_PAGES_QUERY` feeds the
sitemap, the markdown routes and `/llms.txt`. Sections are rendered
by `SectionRenderer` — see [sections](./sections.md).

## Blog page (singleton)

[`src/sanity/schema/documents/blogPage.ts`](../src/sanity/schema/documents/blogPage.ts)

The copy around the post list at `/posts`. In the Studio it is **Blog → Settings**.

| Field | Group | Type | Required | Purpose |
| --- | --- | --- | --- | --- |
| `title` | General | string | Yes | Heading of the blog page, and its name in breadcrumbs and `/llms.txt`. |
| `description` | General | text | No | Line under the heading, and the meta description fallback. |
| `metaTitle` | SEO | string | No | Overrides `title` in search results and `/llms.txt`. |
| `metaDescription` | SEO | text | No | Overrides `description` in search results and `/llms.txt`. |
| `ogImage` | SEO | image | No | Overrides `settings.siteOgImage`. |

**Developer notes.** Read through `getBlogPage()`, `getBlogPageForMetadata()` or
`getPublishedBlogPage()`. Until the document is published, all three return the title and
description in `BLOG_INDEX` ([`src/config/index.ts`](../src/config/index.ts)), so a new project
has a working blog page before anyone opens the Studio.

## Post

[`src/sanity/schema/documents/post.ts`](../src/sanity/schema/documents/post.ts)

A blog article, rendered by the templated `/posts` routes rather than by the page
builder — the deliberate counterpart to `page`. See
[templated pages](./templated-pages.md).

| Field | Group | Type | Required | Purpose |
| --- | --- | --- | --- | --- |
| `title` | General | string | Yes | Headline on the article and in listings. |
| `slug` | General | slug | Yes | URL segment under `/posts`, generated from the title, max 96 chars. |
| `publishedAt` | General | datetime | No | Orders the index and supplies the displayed date. Defaults to now. Falls back to `_createdAt` when unset. |
| `excerpt` | General | text (max 300) | No | Listing summary and meta-description fallback. |
| `coverImage` | General | image (hotspot) | No | Article header and listing card. |
| `content` | Content | Portable Text | Yes | The body. Accepts rich-text blocks (with superscript and subscript), `contentImage` images and `table`s. |
| `metaTitle` | SEO | string | No | Overrides `title` in search results. |
| `metaDescription` | SEO | text | No | Overrides `excerpt`. |
| `ogImage` | SEO | image | No | Overrides `coverImage` for social previews. |
| `noIndex` | SEO | boolean | No | Keeps the post out of search indexes. |
| `geo` | AI & LLMs | `geo` object | No | Listing in `/llms.txt` and a summary for agents. Hidden while `noIndex` is on. |

Posts have no drag order. The Studio lists them newest `publishedAt` first, the
order the site uses.

Everything beyond title, slug and content is optional on purpose, so an existing
dataset keeps validating after an upgrade and the templates degrade gracefully.

**Developer notes.** Queries: `POSTS_PAGE_QUERY` (paged index, sliced in GROQ),
`POSTS_COUNT_QUERY`, `POST_QUERY` (single article with body), `POST_SLUGS_QUERY`
(`generateStaticParams`), `RELATED_POSTS_QUERY`, `LLM_POSTS_QUERY` (the
sitemap, the markdown routes and `/llms.txt`).
Ordering everywhere is `coalesce(publishedAt, _createdAt) desc`, so a post with
no date still lands sensibly. Body rendering happens in
[`src/components/utility/RichText.tsx`](../src/components/utility/RichText.tsx) via
`@portabletext/react`.

Editors add a table from the editor's insert menu and type into its cells in
place. A `table` stores `headerRows` and `rows`, each `tableRow` stores `cells`,
and each `tableCell` stores Portable Text in `content`. The names are bound to
Sanity's table editor in
[`tablePlugins.ts`](../src/sanity/schema/constructors/tablePlugins.ts), so rename
them in both places. The page renders an HTML table that scrolls sideways, and
the markdown copy is a GFM table.

`post` is registered in
[`src/config/linkables.ts`](../src/config/linkables.ts), which is what makes
posts pickable as link destinations and reserves `/posts/*` against page routes.

## Redirect

[`src/sanity/schema/documents/base/redirect.ts`](../src/sanity/schema/documents/base/redirect.ts)

An editor-managed redirect, evaluated when no page owns a requested route.

| Field | Type | Required | Purpose |
| --- | --- | --- | --- |
| `route` | slug | Validated | The source path to redirect from. |
| `matchType` | string (`exact` / `prefix`) | Yes | `exact` matches the route alone. `prefix` matches every route *beneath* it. |
| `preserveSlug` | boolean | — | Prefix only: carries the part of the path below the prefix onto the destination. |
| `destination` | `internalDestination` | One of the two | Where it goes: a page, a post, any linkable document, or a static Next route. |
| `destinationUrl` | string | One of the two | A typed address, for what the picker cannot say: a path with a query, or an `https` URL. |
| `statusCode` | number (`308` / `307`) | Yes | 308 permanent (the default), 307 temporary. |
| `orderRank` | hidden | — | Studio ordering. |

Only those two codes are offered, because they are the two a Server Component
can send: Next spells them `permanentRedirect()` and `redirect()`. 301 and 302
would need the redirect to move into `proxy.ts`, which would put a Sanity read
in front of every request.

Validation (`validateRedirectRoute`) applies every page-route rule, then queries
the Content Lake to reject a route an existing page already owns — an `exact`
redirect that shadows a real page would never fire, since the page is matched
first — and to reject a second redirect of the same `matchType` on the same
route.

The page check runs for `exact` redirects only. A prefix covers what sits
*beneath* its route, so a surviving `/work` page and a `/work/*` rule for its
retired children are both reachable, and blocking that pairing would leave the
legacy tree unmigratable. Both queries run through the validation client
(`context.getClient`, drafts perspective, no CDN), so an unpublished redirect
counts and no stale edge copy answers.

That last check replaces the `slug` type's built-in uniqueness rule, which the
field turns off with `isUnique: () => true`. The built-in rule is per document
type and so forbids the pairing this model depends on: an `exact` `/work` and a
`prefix` `/work` are two different rules that share a route on purpose.

### Matching

A prefix covers what is beneath it and never the route itself: a `/work` prefix
catches `/work/kast` but not `/work`, which takes its own `exact` document. The
two rarely move to the same place — a retired index page usually belongs
somewhere different from its children — and a prefix that swallowed its own root
would make that impossible to express.

A prefix on `/` is refused at save time. Matching compares `route + "/"`, so it
would look for a path beginning `//`, which `normalizeSlug` never produces: the
rule saves cleanly and then never fires. It is refused rather than widened into
"every path", because that would turn every 404 on the site into a redirect from
one document, and a mass redirect onto a single page reads to search engines as
a soft 404. Author the home route as an `exact` redirect and use one prefix per
section. `canEverMatch` in [`src/lib/redirects.ts`](../src/lib/redirects.ts)
is the rule.

`preserveSlug` is what turns one document into a whole collection's worth of
redirects: `/work` → `/projects` with it set sends `/work/kast` to
`/projects/kast`. Left off, everything beneath the prefix lands on one page.

Precedence is decided in `src/lib/redirects.ts`, not in GROQ — `REDIRECT_QUERY`
returns every rule that *could* match and `resolveRedirect` picks the winner:
the exact route first, then the longest prefix. Keeping it a pure function is
what makes it testable (`tests/routing/redirects.test.ts`).

**Developer notes.** `REDIRECT_QUERY` runs in
`src/app/(site)/[[...slug]]/page.tsx`
only after `PAGE_QUERY` misses; a resolved destination becomes a Next
`permanentRedirect()` (308) or `redirect()` (307), otherwise `notFound()`.
A migrated path wants 308: a 307 tells search engines to keep indexing the old
URL, so the ranking never reaches the new one. Resolution goes through
`resolveDestinationUrl`, which rejects protocol-relative paths such as
`//evil.com` — without that guard an editable CMS field would be an open
redirect. `appendPreservedSlug` re-runs the same check on the concatenated
result, because `/` plus `/evil.com` spells `//evil.com` even when neither half
was unsafe. These are runtime redirects, not `next.config.ts` ones: they cost a
render pass but do not need a deploy.

A typed `destinationUrl` goes through `resolveTypedAddress` instead, at request
time as well as in the Studio, because a write through the API skips Studio
validation. It accepts a path on this site or a full `https` URL, and refuses
`//host`, `/\host`, other schemes, credentials in the URL, and whitespace or
control characters. An `https` URL can point at any website, so anyone who can
publish a redirect can send visitors off the site.

## Shared objects

| Type | File | Purpose |
| --- | --- | --- |
| `link` | [`objects/link.ts`](../src/sanity/schema/objects/link.ts) | A link with no label. |
| `linkWithLabel` | same file | The same fields plus `label`. |
| `internalDestination` | [`objects/internalDestination.ts`](../src/sanity/schema/objects/internalDestination.ts) | Document reference **or** static path. |
| `geo` | [`objects/geo.ts`](../src/sanity/schema/objects/geo.ts) | Per-document AI controls: `llmsListing`, `llmsSummary`, `schemaType`. |
| Section objects | [`src/sections/<name>/schema.ts`](../src/sections) | `heroSection`, `cardsSection`, `imageTextSection`, `faqSection`. Collected into `sectionTypes` by `bun run sections:gen`. |

Links are covered in [links](./links.md).

## Constructors

Use these instead of hand-writing repeated field definitions
(`src/sanity/schema/constructors/`):

- **`defineSection({ name, title, icon, fields, preview, disablePadding })`** —
  every section, in `src/sections/<name>/schema.ts`. Adds the `padding`, `id` and
  `hidden` configuration fields and the shared preview component.
- **`defineLink({ withLabel })`** — returns `{ type: 'link' }` or
  `{ type: 'linkWithLabel' }`, a reference to the registered type rather than
  inline fields. Spread it to add `name`, `title` or `description`.
- **`defineImage({ name, title, group, description, validation, fields, hotspot })`** —
  an image field accepting WebP/PNG/JPEG/AVIF with LQIP placeholder metadata. Alt text
  comes from the media library's `altText` on the asset, and `defineImage` throws
  when `fields` declares an `alt`, `altText` or `alternativeText` field.

Option types live in
[`src/sanity/schema/constructors/types.ts`](../src/sanity/schema/constructors/types.ts).

## Adding a document type

1. Create the schema under `src/sanity/schema/documents/`.
2. Add it to `schemaTypes` in
   [`src/sanity/schema/index.ts`](../src/sanity/schema/index.ts).
3. Add a list item to the structure in [`sanity.config.ts`](../sanity.config.ts).
4. If it has a public URL, register it in `LINKABLE_DOCUMENTS`
   ([links](./links.md)) and add a Presentation location in
   [`src/sanity/lib/resolve.ts`](../src/sanity/lib/resolve.ts).
5. Add projected queries in `src/sanity/lib/queries/index.ts`, a route under
   `src/app/(site)/`, and sitemap entries.
6. If it has a public URL, give it markdown, a group in `/llms.txt` and JSON-LD
   ([the LLM layer](./llm.md#a-new-document-type)).
7. `bun run typegen`.

## Article embeds and horizontal scrolling

For a custom HTML article block, run the snippet in a sandboxed iframe with
an opaque origin. Render a recognized video with its provider player URL.
Grant allow-same-origin only for exact, trusted provider hosts that need
their origin for playback. Keep the site's own hosts out of that list.
If a snippet reports its height with postMessage, check the sending frame
and message shape and clamp the requested size before applying it.

When adding a table or code block with horizontal overflow, give its scroll
container keyboard focus and a region name. Use the caption when available,
then the preceding heading plus the block type. Disambiguate repeated labels
within the article. Keep visible captions when a reader needs them.
