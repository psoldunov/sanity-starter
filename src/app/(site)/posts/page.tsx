import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Pagination from '@/components/blog/Pagination';
import PostCard from '@/components/blog/PostCard';
import Container from '@/components/layout/Container';
import JsonLd from '@/components/utility/JsonLd';
import { BLOG_INDEX, DEFAULT_SITE_NAME, SITE_LOCALE } from '@/config';
import { documentPath } from '@/lib/links';
import { htmlPathToMarkdownPath } from '@/lib/markdown/paths';
import { stripSiteTitleSuffix } from '@/lib/metadataTitles';
import { buildPageJsonLd } from '@/lib/structuredData';
import { firstText } from '@/lib/text';
import { getSiteUrl } from '@/lib/url';
import {
	getBlogPage,
	getBlogPageForMetadata,
	getSettingsForMetadata,
} from '@/sanity/lib/fetchers';
import { sanityFetch } from '@/sanity/lib/live';
import { POSTS_COUNT_QUERY, POSTS_PAGE_QUERY } from '@/sanity/lib/queries';
import { getCachedOGImageUrl, getOGImageAlt } from '@/sanity/lib/utils';

/** Posts shown per page of the index. */
const PAGE_SIZE = 9;

/**
 * Metadata for the blog index. Page 1 is canonical to `/posts`; page N > 1 to
 * `/posts?page=N`, so each page is its own indexable URL. An invalid `page`
 * param falls back to `/posts` — the page itself 404s, so nothing is indexed.
 * Page 1 names `/posts.md` as its `text/markdown` alternate; that markdown is
 * the unpaginated list, so later pages name none.
 *
 * @param props.searchParams - The request's search params.
 * @returns The page metadata.
 */
export async function generateMetadata({
	searchParams,
}: {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
	const [blog, settings, { page: pageParam }] = await Promise.all([
		getBlogPageForMetadata(),
		getSettingsForMetadata(),
		searchParams,
	]);
	const page = parsePageParam(pageParam);
	const base = documentPath('post');
	const canonical = page !== null && page > 1 ? `${base}?page=${page}` : base;
	const siteName = settings?.siteName || DEFAULT_SITE_NAME;
	const ogImage = getCachedOGImageUrl(blog.ogImage, settings?.siteOgImage);

	return {
		title: stripSiteTitleSuffix(blog.metaTitle, siteName) ||
			stripSiteTitleSuffix(blog.title, siteName) || { absolute: siteName },
		description: firstText(
			blog.metaDescription,
			blog.description,
			settings?.siteDescription,
		),
		alternates: {
			canonical,
			types:
				page === 1
					? {
							'text/markdown': `${getSiteUrl()}${htmlPathToMarkdownPath(base)}`,
						}
					: undefined,
		},
		openGraph: {
			images: ogImage
				? [
						{
							url: ogImage,
							alt: getOGImageAlt(blog.ogImage, settings?.siteOgImage),
						},
					]
				: [],
			siteName: settings?.siteName || undefined,
			type: 'website',
			url: canonical,
			locale: SITE_LOCALE.openGraph,
		},
	};
}

/**
 * Parses the `page` search param into a 1-based page number.
 *
 * Canonical digits only, deliberately: no sign, no exponent, no leading zero.
 * `Number.parseInt` reads `'1e10'` as `1` and stops at the first non-digit, and
 * `'01'` is the same page as `'1'`, so a lenient parse serves page-one content
 * at an unbounded number of distinct URLs. Anything that is not the canonical
 * spelling of a positive integer is not a page, and the caller turns it into a
 * 404.
 *
 * @param value - Raw search param value.
 * @returns A page number of at least 1, or `null` when the param is not one.
 */
function parsePageParam(value: string | string[] | undefined): number | null {
	const raw = Array.isArray(value) ? value[0] : value;
	if (raw === undefined) return 1;

	if (!/^[1-9]\d*$/.test(raw)) return null;

	const parsed = Number(raw);
	return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Blog index — a templated route, deliberately not built from page sections.
 *
 * Paging happens in GROQ (`[$start...$end]`) rather than by fetching every post
 * and slicing in the app, so page 12 costs the same as page 1.
 *
 * Past the last page is a real 404, not a 200 rendering the empty state:
 * otherwise `?page=<n>` is an unbounded crawlable space of soft 404s.
 *
 * @param props.searchParams - The request's search params.
 * @returns The blog index.
 */
export default async function PostsIndexPage({
	searchParams,
}: {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const { page: pageParam } = await searchParams;
	const currentPage = parsePageParam(pageParam);
	if (currentPage === null) notFound();

	const start = (currentPage - 1) * PAGE_SIZE;

	const [{ data: posts }, { data: total }, blog, blogMetadata, settings] =
		await Promise.all([
			sanityFetch({
				query: POSTS_PAGE_QUERY,
				params: { start, end: start + PAGE_SIZE },
			}),
			sanityFetch({ query: POSTS_COUNT_QUERY, stega: false }),
			getBlogPage(),
			getBlogPageForMetadata(),
			getSettingsForMetadata(),
		]);

	const totalPages = Math.max(1, Math.ceil((total ?? 0) / PAGE_SIZE));

	if (currentPage > totalPages) notFound();

	return (
		<main id='main'>
			{currentPage === 1 && (
				<JsonLd
					data={buildPageJsonLd({
						siteUrl: getSiteUrl(),
						path: documentPath('post'),
						name: blogMetadata.title,
						description: firstText(
							blogMetadata.metaDescription,
							blogMetadata.description,
							settings?.siteDescription,
						),
						language: SITE_LOCALE.language,
						homeName: settings?.siteName || 'Home',
						type: 'CollectionPage',
					})}
				/>
			)}
			<Container className='py-16'>
				<header className='mb-12 max-w-2xl'>
					<h1 className='text-4xl font-semibold tracking-tight text-foreground'>
						{blog.title}
					</h1>
					{blog.description && (
						<p className='mt-4 text-lg text-muted'>{blog.description}</p>
					)}
				</header>

				{posts.length === 0 ? (
					<p className='rounded-theme border border-dashed border-border p-12 text-center text-muted'>
						{BLOG_INDEX.empty}
					</p>
				) : (
					<div className='grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3'>
						{posts.map((post, index) => (
							<PostCard
								key={post._id}
								post={post}
								preload={currentPage === 1 && index === 0}
							/>
						))}
					</div>
				)}

				<Pagination
					currentPage={currentPage}
					totalPages={totalPages}
					basePath={documentPath('post')}
				/>
			</Container>
		</main>
	);
}
