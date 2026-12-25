import { DEFAULT_SITE_NAME } from '@/config';
import { indexGroups, llmsTxt } from '@/lib/markdown/indexFiles';
import { llmResponse } from '@/lib/markdown/response';
import { getSiteUrl } from '@/lib/url';
import {
	getIndexablePages,
	getIndexablePosts,
	getPublishedSettings,
} from '@/sanity/lib/fetchers';

/**
 * @file `/llms.txt`: the site in brief for language models, listing every listed
 * page and post by its markdown URL. Static, like `sitemap.xml`.
 */
export const dynamic = 'force-static';

/**
 * Builds `/llms.txt` from the published settings and indexable documents.
 *
 * @returns The file, as `text/plain`.
 */
export async function GET() {
	const [pages, posts, settings] = await Promise.all([
		getIndexablePages(),
		getIndexablePosts(),
		getPublishedSettings(),
	]);

	const siteName = settings?.siteName || DEFAULT_SITE_NAME;
	const body = llmsTxt({
		siteName,
		summary: settings?.siteDescription,
		groups: indexGroups(pages, posts, {
			siteUrl: getSiteUrl(),
			siteName,
			siteDescription: settings?.siteDescription,
		}),
	});

	return llmResponse(body, { format: 'text' });
}
