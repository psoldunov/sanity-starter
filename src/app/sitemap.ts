import type { MetadataRoute } from 'next';
import { LINKABLE_DOCUMENTS } from '@/config/linkables';
import { documentPath } from '@/lib/links';
import { getSiteUrl, toAbsoluteUrl } from '@/lib/url';
import { getIndexablePages, getIndexablePosts } from '@/sanity/lib/fetchers';

/**
 * Published readers for indexable collections. Register one only when
 * both the collection index and detail pages are public.
 */
const sitemapReaders = new Map<
	string,
	() => Promise<readonly { slug: string | null; _updatedAt: string }[]>
>([['post', getIndexablePosts]]);

/**
 * sitemap.xml.
 *
 * Reads the same stega-free, published, indexable lists as the LLM index
 * files, so the two can never disagree about which documents exist. The reads
 * are issued together — they do not depend on each other.
 *
 * @returns One entry per indexable document and collection index.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const baseUrl = getSiteUrl();

	const [pages, collections] = await Promise.all([
		getIndexablePages(),
		Promise.all(
			LINKABLE_DOCUMENTS.flatMap(({ type }) => {
				const read = sitemapReaders.get(type);
				return read ? [read().then((items) => ({ type, items }))] : [];
			}),
		),
	]);

	const pageEntries: MetadataRoute.Sitemap = pages.flatMap(
		({ route, _updatedAt }) => {
			if (!route) return [];
			const isHome = route === '/';

			return [
				{
					url: toAbsoluteUrl(baseUrl, route),
					lastModified: _updatedAt || new Date(),
					changeFrequency: isHome ? ('daily' as const) : ('weekly' as const),
					priority: isHome ? 1 : 0.9,
				},
			];
		},
	);

	const collectionEntries: MetadataRoute.Sitemap = collections.flatMap(
		({ type, items }) => [
			{
				url: baseUrl + documentPath(type),
				lastModified: new Date(),
				changeFrequency: 'daily',
				priority: 0.9,
			},
			...items.flatMap(({ slug, _updatedAt }) =>
				slug
					? [
							{
								url: baseUrl + documentPath(type, slug),
								lastModified: _updatedAt || new Date(),
								changeFrequency: 'weekly' as const,
								priority: 0.8,
							},
						]
					: [],
			),
		],
	);

	return [...pageEntries, ...collectionEntries];
}
