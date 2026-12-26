import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import JsonLd from '@/components/utility/JsonLd';
import { SectionRenderer } from '@/components/utility/SectionRenderer';
import { DEFAULT_SITE_NAME, SITE_LOCALE } from '@/config';
import { htmlPathToMarkdownPath } from '@/lib/markdown/paths';
import { stripSiteTitleSuffix } from '@/lib/metadataTitles';
import { resolveRedirect } from '@/lib/redirects';
import { hasDynamicParams, normalizeSlug, splitSlug } from '@/lib/slug';
import { buildPageJsonLd } from '@/lib/structuredData';
import { firstText } from '@/lib/text';
import { getSiteUrl, toAbsoluteUrl } from '@/lib/url';
import {
	getPage,
	getPageForMetadata,
	getSettingsForMetadata,
} from '@/sanity/lib/fetchers';
import { sanityFetch } from '@/sanity/lib/live';
import { PAGE_ROUTES_QUERY, REDIRECT_QUERY } from '@/sanity/lib/queries';
import { getCachedOGImageUrl, getOGImageAlt } from '@/sanity/lib/utils';

export async function generateStaticParams() {
	const { data } = await sanityFetch({
		query: PAGE_ROUTES_QUERY,
		stega: false,
		perspective: 'published',
	});

	return data.flatMap(({ route }) =>
		route ? [{ slug: splitSlug(route) }] : [],
	);
}

/**
 * Metadata for a CMS page.
 *
 * A `noIndex` page needs the `robots` tag: robots.txt asks crawlers not to
 * fetch a URL, it does not stop them indexing it. Such a page has no markdown
 * either, so it gets no `text/markdown` alternate.
 *
 * @param props.params - The route params; `slug` is absent on the home page.
 * @returns The metadata, or a "Not found" title when the page does not render.
 */
export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
	const { slug } = await params;
	const currentPath = normalizeSlug(slug);

	const [page, settings] = await Promise.all([
		getPageForMetadata(currentPath),
		getSettingsForMetadata(),
	]);

	if (!page?.sections?.some((section) => !section.hidden)) {
		return { title: 'Not found' };
	}

	const siteName = settings?.siteName || DEFAULT_SITE_NAME;
	const siteUrl = getSiteUrl();
	const canonicalUrl = toAbsoluteUrl(siteUrl, currentPath);
	const ogImage = getCachedOGImageUrl(page.ogImage, settings?.siteOgImage);

	return {
		title: stripSiteTitleSuffix(page.metaTitle, siteName) ||
			stripSiteTitleSuffix(page.title, siteName) || { absolute: siteName },
		description: firstText(page.metaDescription, settings?.siteDescription),
		robots: page.noIndex ? { index: false, follow: false } : undefined,
		alternates: {
			canonical: canonicalUrl,
			types: page.noIndex
				? undefined
				: {
						'text/markdown': `${siteUrl}${htmlPathToMarkdownPath(currentPath)}`,
					},
		},
		openGraph: {
			images: ogImage
				? [
						{
							url: ogImage,
							alt: getOGImageAlt(page.ogImage, settings?.siteOgImage),
						},
					]
				: [],
			siteName: settings?.siteName || undefined,
			type: 'website',
			url: canonicalUrl,
			locale: SITE_LOCALE.openGraph,
		},
	};
}

/**
 * The page's structured data, from the stega-free reads `generateMetadata`
 * already made — so it costs no second fetch, and no click-to-edit characters
 * reach the JSON-LD.
 *
 * FAQ entries come only from sections a visitor can see: a hidden section is
 * not rendered.
 *
 * @param props.slug - Normalised route, e.g. `/about`.
 * @returns The page's JSON-LD, or `null` without a page or a site name.
 */
async function PageJsonLd({ slug }: { slug: string }) {
	const [page, settings] = await Promise.all([
		getPageForMetadata(slug),
		getSettingsForMetadata(),
	]);
	const siteName = settings?.siteName;
	if (!page || !siteName) return null;

	const siteUrl = getSiteUrl();
	const ogImage = getCachedOGImageUrl(page.ogImage, settings.siteOgImage);
	const faqs = (page.sections ?? []).flatMap((section) =>
		section._type === 'faqSection' && !section.hidden
			? (section.items ?? [])
			: [],
	);

	return (
		<JsonLd
			data={buildPageJsonLd({
				siteUrl,
				path: slug,
				name:
					slug === '/'
						? siteName
						: stripSiteTitleSuffix(page.title, siteName) ||
							stripSiteTitleSuffix(page.metaTitle, siteName) ||
							siteName,
				description: firstText(page.metaDescription, settings.siteDescription),
				imageUrl: ogImage && `${siteUrl}${ogImage}`,
				language: SITE_LOCALE.language,
				homeName: siteName,
				faqs,
				type: page.geo?.schemaType,
				dateModified: page._updatedAt,
			})}
		/>
	);
}

/**
 * Renders a CMS page, or follows a redirect rule when no page owns the route.
 *
 * SECURITY: a redirect destination is editor-authored, so `typedRoutes` cannot
 * check it at build time and the URL is cast. `resolveRedirect` is the
 * guarantee: every branch ends in `isSafeInternalPath`, which rejects the
 * `//host` and `/\host` forms that would turn this into an open redirect.
 *
 * A permanent move answers 308, so the old route's ranking passes to the
 * destination. A 307 tells search engines to keep indexing the old URL.
 *
 * A hidden section renders as null outside draft mode, so it must not take the
 * first-section slot (and its LCP preload) from the first visible one.
 *
 * @param props.params - The route params; `slug` is absent on the home page.
 * @param props.searchParams - Awaited only when a section needs them.
 * @returns The page.
 */
export default async function PageComponent({
	params,
	searchParams,
}: {
	params: Promise<{ slug?: string[] }>;
	searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
	const { slug } = await params;
	const normalizedSlug = normalizeSlug(slug);

	const page = await getPage(normalizedSlug);

	if (!page) {
		const { data: redirectData } = await sanityFetch({
			query: REDIRECT_QUERY,
			params: { slug: normalizedSlug },
			stega: false,
		});

		const match = resolveRedirect(redirectData, normalizedSlug);
		if (match) {
			const url = match.url as Parameters<typeof redirect>[0];

			if (match.statusCode === 308) {
				permanentRedirect(url);
			}

			redirect(url);
		}

		notFound();
	}

	if (!page.sections?.length) {
		notFound();
	}

	const searchParamsObj = hasDynamicParams(page)
		? await searchParams
		: undefined;

	const firstVisibleIndex = page.sections.findIndex(
		(section) => !section.hidden,
	);

	if (firstVisibleIndex === -1 && !(await draftMode()).isEnabled) notFound();

	return (
		<main id='main'>
			<PageJsonLd slug={normalizedSlug} />
			{page.sections.map((section, index) => (
				<SectionRenderer
					key={section._key}
					section={section}
					searchParams={searchParamsObj}
					isFirstSection={index === firstVisibleIndex}
				/>
			))}
		</main>
	);
}
