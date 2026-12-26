import { DEFAULT_SITE_NAME } from '@/config';
import { indexGroups, sitemapMarkdown } from '@/lib/markdown/indexFiles';
import { llmResponse } from '@/lib/markdown/response';
import { getSiteUrl } from '@/lib/url';
import {
	getIndexablePages,
	getIndexablePosts,
	getPublishedBlogPage,
	getPublishedSettings,
} from '@/sanity/lib/fetchers';

/**
 * @file `/sitemap.md`: `/llms.txt` without the descriptions. Search engines read
 * `sitemap.xml`; this one is for agents, and lists markdown URLs.
 *
 * `MARKDOWN_PATH` in `next.config.ts` leaves this path out, so it is neither
 * rewritten to a page's markdown nor given a page's canonical `Link`.
 */
export const dynamic = 'force-static';

/**
 * Builds `/sitemap.md` from the published settings and indexable documents.
 *
 * @returns The file, as `text/markdown`.
 */
export async function GET() {
	const [pages, posts, blog, settings] = await Promise.all([
		getIndexablePages(),
		getIndexablePosts(),
		getPublishedBlogPage(),
		getPublishedSettings(),
	]);

	const body = sitemapMarkdown(
		indexGroups(pages, posts, {
			blog,
			siteUrl: getSiteUrl(),
			siteName: settings?.siteName || DEFAULT_SITE_NAME,
		}),
	);

	return llmResponse(body, { format: 'markdown' });
}
