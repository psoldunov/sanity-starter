# Alt Text Comes From the Media Library

**Every image's alt text is the asset's `altText`, the field `sanity-plugin-media` keeps on the
`sanity.imageAsset` document.** Editors write it once per asset in the Studio's Media tool, and
every page, card and markdown file that shows the asset reads that one value. A site built from
this starter keeps it that way: alt text lives on the asset and nowhere else.

A second alt field splits one fact across two places. Editors fill one and forget the other, the
copies drift, and nobody can tell which one the page renders. A site forked from this starter grew
four of them (an `alt` inside three images and a `menuImageAlt` beside one) and needed a data
migration across 32 assets and 19 documents to get back to one.

## Adding an image

1. Declare the field with `defineImage()` (`src/sanity/schema/constructors/defineImage.ts`). Its
   `fields` hold display data such as a `caption`. Alt text stays out of the schema entirely,
   inside the image and beside it: no `alt`, `altText`, `menuImageAlt` or `logoAlt` string.
   `defineImage` throws on an `alt`, `altText` or `alternativeText` sub-field, which fails
   `bun run typegen` and the Studio; a sibling field has no guard but this rule.
2. Project `asset->` in the fragment. A bare asset reference carries no `altText`.
3. Render with `SmartImage`. It calls `resolveAltText` in `src/lib/image.ts`, which picks the
   asset's `altText`, then the `alt` prop, then the image's `caption`. The markdown serializers
   (`sectionImage`, `postBodyToMarkdown`, `postToMarkdown`) call the same function, so the page and
   its `.md` copy agree.

## The `alt` prop and `decorative`

- `alt` is a fallback for an asset nobody has described yet, filled from data the component
  already has: the brand name on a header logo, a post's title on its cover. The asset's
  `altText` overrides it. Source it from a field that means something else (a name, a title),
  never from a field created to hold alt text.
- `decorative` marks a purely presentational image and is the only way to render an empty alt.
  Without it, `SmartImage` logs `no alt text for …` in development.

## One asset, different meanings

Write the asset's `altText` so it is true wherever the asset appears. When one placement needs
more, say it in that placement's caption or the copy beside the image.

## A site that already has alt fields

Move the values before deleting the fields, since deleting a field leaves its data orphaned and
invisible in the Studio:

1. Write a migration that copies each field's value to its asset's `altText` where the asset has
   none, then unsets the old field. When one asset carries different values in different
   documents, keep one and list the rest for an editor to review.
2. Run it against a dataset backup first, then production.
3. Delete the fields from the schema, their projections from the queries, and every `alt=` prop
   that read them.
