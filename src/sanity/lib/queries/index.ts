import { defineQuery } from 'next-sanity';
import { INTERNAL_DESTINATION_PROJECTION } from '@/sanity/lib/fragments';
import { SECTION_FRAGMENTS } from '@/sections/fragments.generated';

/**
 * @file Every query below projects only the fields its call site actually reads.
 *
 * That is deliberate and it is the single biggest performance lever in this
 * starter: an unprojected `*[_type == "page"]` returns every field of every
 * page — including the whole section tree and every image object — to a sitemap
 * that needs two strings. Keep new queries projected.
 */

/** Site-wide settings: header, footer and the SEO defaults every page inherits. */
export const SITE_SETTINGS_QUERY = defineQuery(`*[_type == "settings"][0]{
  siteName,
  siteDescription,
  siteOgImage { ..., asset-> },
  socialLinks,
  headerMenu[] {
    ...,
    page ${INTERNAL_DESTINATION_PROJECTION}
  },
  footerNav[] {
    ...,
    links[] {
      ...,
      page ${INTERNAL_DESTINATION_PROJECTION}
    }
  }
}`);

/**
 * Routes of every page that renders, for `generateStaticParams`. One field, not
 * the tree. A page with no visible sections answers 404, so it is not prerendered;
 * `count()` of a missing field is `null`, which fails the comparison.
 */
export const PAGE_ROUTES_QUERY = defineQuery(
	`*[_type == "page" && defined(route.current) && count(sections[hidden != true]) > 0]{ "route": route.current }`,
);

/**
 * A single page with its section tree, for the catch-all route and for the
 * page's markdown, which reads `_updatedAt` for its front matter.
 *
 * `SECTION_FRAGMENTS` is written by `bun run sections:gen` from every
 * `src/sections/<name>/fragment.ts`; a section with no fragment there reaches
 * its component with unresolved image and link references.
 */
export const PAGE_QUERY =
	defineQuery(`*[_type == "page" && route.current == $slug][0]{
  _updatedAt,
  title,
  "route": route.current,
  metaTitle,
  metaDescription,
  noIndex,
  ogImage { ..., asset-> },
  geo,
  sections[] {
    ...,
    ${SECTION_FRAGMENTS}
  }
}`);

/**
 * Every redirect that could handle a route, used when no page matches it.
 *
 * Returns candidates rather than one document because two rules can both apply:
 * an exact route and any number of prefixes above it. `resolveRedirect`
 * (`src/lib/redirects.ts`) picks between them — exact first, then the longest
 * prefix — so the precedence is pure and testable rather than buried in GROQ.
 */
export const REDIRECT_QUERY = defineQuery(`*[_type == "redirect" && (
  (matchType != "prefix" && route.current == $slug) ||
  (matchType == "prefix" && string::startsWith($slug, route.current + "/"))
)]{
  "route": route.current,
  matchType,
  preserveSlug,
  statusCode,
  destinationUrl,
  destination ${INTERNAL_DESTINATION_PROJECTION}
}`);

/**
 * Indexable pages: `sitemap.xml`, the `.md` routes' static params and the index
 * files (`/llms.txt`, `/llms-full.txt`, `/sitemap.md`). Excludes `noIndex` pages
 * and pages with no visible sections, which answer 404 as HTML and as markdown.
 * `llmsListing` is filtered in code, because an unlisted page still gets its
 * markdown.
 */
export const LLM_PAGES_QUERY = defineQuery(
	`*[_type == "page" && defined(route.current) && noIndex != true && count(sections[hidden != true]) > 0] | order(route.current asc){
  "route": route.current,
  _updatedAt,
  title,
  metaTitle,
  metaDescription,
  "llmsSummary": geo.llmsSummary,
  "llmsListing": geo.llmsListing
}`,
);

/** Slugs of every post, for `generateStaticParams`. */
export const POST_SLUGS_QUERY = defineQuery(
	`*[_type == "post" && defined(slug.current)]{ "slug": slug.current }`,
);

/** Indexable posts, newest first, for the sitemap and the LLM layer. */
export const LLM_POSTS_QUERY = defineQuery(
	`*[_type == "post" && defined(slug.current) && noIndex != true] | order(coalesce(publishedAt, _createdAt) desc){
  "slug": slug.current,
  _updatedAt,
  title,
  metaTitle,
  metaDescription,
  excerpt,
  "llmsSummary": geo.llmsSummary,
  "llmsListing": geo.llmsListing
}`,
);

/**
 * One page of the blog index, newest first. `$start`/`$end` are a GROQ slice, so
 * the Content Lake does the paging rather than the app slicing a full list.
 */
export const POSTS_PAGE_QUERY =
	defineQuery(`*[_type == "post" && defined(slug.current)] | order(coalesce(publishedAt, _createdAt) desc)[$start...$end]{
  _id,
  title,
  "slug": slug.current,
  excerpt,
  "publishedAt": coalesce(publishedAt, _createdAt),
  coverImage {
    ...,
    asset->
  }
}`);

/** The blog index's copy and SEO fields, from the `blogPage` singleton. */
export const BLOG_PAGE_QUERY = defineQuery(`*[_type == "blogPage"][0]{
  title,
  description,
  metaTitle,
  metaDescription,
  ogImage { ..., asset-> }
}`);

/** Total post count, for pagination controls. */
export const POSTS_COUNT_QUERY = defineQuery(
	`count(*[_type == "post" && defined(slug.current)])`,
);

/** A single post with its body, for the article template and its markdown. */
export const POST_QUERY =
	defineQuery(`*[_type == "post" && slug.current == $slug][0]{
  _updatedAt,
  title,
  "slug": slug.current,
  excerpt,
  "publishedAt": coalesce(publishedAt, _createdAt),
  metaTitle,
  metaDescription,
  noIndex,
  ogImage { ..., asset-> },
  geo,
  coverImage {
    ...,
    asset->
  },
  content[] {
    ...,
    _type == "contentImage" => {
      ...,
      asset->
    }
  }
}`);

/** Sibling posts shown under an article, excluding the article itself. */
export const RELATED_POSTS_QUERY =
	defineQuery(`*[_type == "post" && defined(slug.current) && slug.current != $slug] | order(coalesce(publishedAt, _createdAt) desc)[0...3]{
  _id,
  title,
  "slug": slug.current,
  excerpt,
  "publishedAt": coalesce(publishedAt, _createdAt),
  coverImage {
    ...,
    asset->
  }
}`);
