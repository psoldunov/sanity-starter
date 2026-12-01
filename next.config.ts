import type { NextConfig } from 'next';
import { API_CATALOG_LINK } from './src/config/llm';

/** Where the markdown route handler lives. */
const MARKDOWN_ROUTE = '/api/markdown';

/**
 * A document's markdown path without its `.md`, e.g. `about` for `/about.md`.
 * Anything under `/api/` is an app route, and `/sitemap.md` a file of its own
 * (`src/app/sitemap.md/`), so neither is a document's markdown.
 */
const DOCUMENT_PATH = '(?!api/|sitemap\\.md$).+';

/** A document's markdown URL, e.g. `/about.md`: rewritten to the route. */
const MARKDOWN_PATH = `/:path(${DOCUMENT_PATH})\\.md`;

/**
 * Every URL except a document's markdown, public or under the route handler's
 * own path. The route handler writes the `Link` header of those itself.
 */
const NOT_MARKDOWN_PATH = `/:path((?!api/markdown/|${DOCUMENT_PATH}\\.md$).*)`;

/**
 * Which origins may frame the site, the Studio at `/admin` included.
 *
 * @remarks
 * `'self'` lets the embedded Studio frame the site in Presentation.
 * `https://www.sanity.io` lets the Sanity Dashboard embed the Studio. The
 * Dashboard also runs a server-side check
 * (`www.sanity.io/api/dashboard/applications/embeddable`) that ignores
 * wildcards: with only `https://*.sanity.io` the Studio loads, yet the
 * Dashboard still shows "Unable to load studio". Sanity's docs list either
 * origin as enough (https://www.sanity.io/docs/dashboard/dashboard-configure);
 * only the literal one passes the check (verified 2026-12-01).
 * `https://*.sanity.io` covers Sanity's other subdomains.
 * `https://*.sanity.studio` covers a Studio on Sanity's hosting.
 * `X-Frame-Options` cannot express a list like this, so it is not set.
 */
const FRAME_ANCESTORS =
	"frame-ancestors 'self' https://www.sanity.io https://*.sanity.io https://*.sanity.studio";

/**
 * A URL an agent may ask for as markdown: no file extension, and not one of
 * the app's own routes (`/api`, the Studio at `/admin`, `/_next`) or the blog
 * index at `/posts`, which is paginated and has no markdown of its own — the
 * `Posts` group in `/llms.txt` is its counterpart. A path with a dot is a
 * file, so `/sitemap.xml` or `/llms.txt` requested with `Accept: text/markdown`
 * still gets the file.
 *
 * The list repeats `PROTECTED_ROUTE_PATTERNS` (`src/config/index.ts`), which
 * this file cannot import: its `@/` imports do not resolve here. A route added
 * to `STATIC_ROUTES` belongs on it too until the markdown route can serve it;
 * otherwise an agent asking for its markdown gets a 404 where a browser gets
 * the page.
 */
const PAGE_PATH = '/:path((?!(?:api|admin|_next)(?:/|$))(?!posts$)[^.]+)';

/**
 * `Accept` lists `text/markdown` before any `text/html`. Next anchors the
 * pattern at both ends.
 *
 * shortcut: reads the order of the list, not its q-values, so
 * `text/html;q=0.1, text/markdown` still gets HTML and
 * `text/markdown;q=0, text/html` gets markdown. The match is also
 * case-sensitive (Next builds the RegExp without `i`), so `Text/Markdown`
 * gets HTML. Parse the header in a proxy if a real client ever sends these.
 */
const ACCEPTS_MARKDOWN = [
	{
		type: 'header' as const,
		key: 'accept',
		value: '(?:(?!text/html).)*text/markdown.*',
	},
];

const nextConfig: NextConfig = {
	typedRoutes: true,

	images: {
		formats: ['image/avif', 'image/webp'],
		remotePatterns: [
			{
				protocol: 'https',
				hostname: 'cdn.sanity.io',
				/**
				 * This project only: an open pattern would let anyone run any Sanity
				 * image through this site's optimiser, billed to this deployment.
				 */
				pathname: `/images/${process.env.NEXT_PUBLIC_SANITY_PROJECT_ID}/**`,
			},
		],
		qualities: [75, 85, 100],
	},

	/**
	 * The response headers: security headers on every URL, framing limited to
	 * `FRAME_ANCESTORS`.
	 *
	 * `Link` points every response at the RFC 9727 API catalog, except a
	 * document's markdown. That route handler sets `Link` itself, because only it
	 * knows whether the document exists: a found document also names its HTML
	 * page as canonical, a 404 does not. A header both set would be resolved
	 * differently by `next start` (config wins) and by Vercel (the handler wins),
	 * so exactly one of them owns it per URL.
	 *
	 * @returns The header rules.
	 */
	async headers() {
		return [
			{
				source: '/:path*',
				headers: [
					{ key: 'X-Content-Type-Options', value: 'nosniff' },
					{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
					{ key: 'Content-Security-Policy', value: FRAME_ANCESTORS },
				],
			},
			{
				source: NOT_MARKDOWN_PATH,
				headers: [{ key: 'Link', value: API_CATALOG_LINK }],
			},
		];
	},

	/**
	 * Content negotiation, as a 307 to the document's `.md` URL. Never make it a
	 * 308 or give it a `Cache-Control`. See
	 * docs/adr/0001-negotiate-markdown-with-a-307-redirect.md.
	 *
	 * @returns The redirect rules.
	 */
	async redirects() {
		return [
			{
				source: '/',
				has: ACCEPTS_MARKDOWN,
				destination: '/index.md',
				permanent: false,
			},
			{
				source: PAGE_PATH,
				has: ACCEPTS_MARKDOWN,
				destination: '/:path.md',
				permanent: false,
			},
		];
	},

	/**
	 * Sends each document's `.md` URL to the markdown route handler.
	 *
	 * `afterFiles`, so a file added at a `.md` path later still wins over the
	 * document markdown, while the rewrite runs before the `[[...slug]]`
	 * catch-all would claim the path. `MARKDOWN_PATH` skips `/api/`: without
	 * that, the rewritten path would come back through here as
	 * `/api/markdown/api/markdown/about.md`.
	 *
	 * @returns The rewrite rules.
	 */
	async rewrites() {
		return {
			afterFiles: [
				{
					source: MARKDOWN_PATH,
					destination: `${MARKDOWN_ROUTE}/:path.md`,
				},
			],
		};
	},
};

export default nextConfig;
