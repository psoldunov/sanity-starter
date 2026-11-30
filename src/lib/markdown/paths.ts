/**
 * @file Where a document's markdown lives: `/` → `/index.md`, `/about` →
 * `/about.md`, `/posts/hello` → `/posts/hello.md`.
 *
 * A page routed `/index` would collide with the home page's file and is not
 * served as markdown; the home page wins.
 *
 * The two functions are the whole contract between a document and its
 * markdown. The `.md` route handler reads a document through
 * `markdownPathToHtmlPath`; the `<link rel="alternate">` on every page and
 * post, the llms.txt and sitemap.md entries and `generateStaticParams` all
 * build URLs with `htmlPathToMarkdownPath`. If the two drift apart, every
 * advertised `.md` URL 404s and nothing looks wrong in a browser.
 */

const EXTENSION = '.md';
const HOME_MARKDOWN_PATH = '/index.md';

/**
 * The markdown path of a page or post.
 *
 * @param path - Its HTML path, e.g. `/about`.
 * @returns Its markdown path, e.g. `/about.md`.
 */
export function htmlPathToMarkdownPath(path: string): string {
	return path === '/' ? HOME_MARKDOWN_PATH : `${path}${EXTENSION}`;
}

/**
 * The HTML path a markdown path belongs to.
 *
 * `/.md` and `/a/.md` name no page.
 *
 * @param path - A requested path, e.g. `/about.md`.
 * @returns The HTML path, e.g. `/about`, or `undefined` when the path is not
 *   a markdown path.
 */
export function markdownPathToHtmlPath(path: string): string | undefined {
	if (path === HOME_MARKDOWN_PATH) return '/';
	if (!path.startsWith('/') || !path.endsWith(EXTENSION)) return undefined;

	const htmlPath = path.slice(0, -EXTENSION.length);

	if (htmlPath === '' || htmlPath.endsWith('/')) return undefined;

	return htmlPath;
}
