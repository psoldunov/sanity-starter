import { resolveLinkHref } from '@/lib/links';
import type { ResolvedDestination } from '@/types';

/**
 * Makes a link absolute, resolving it as a browser would from the page it is
 * on. Markdown is read away from that page, so a bare `/about` or `contact`
 * would point nowhere.
 *
 * For a CMS `link` field, use `linkUrl`, which resolves it first.
 *
 * A valid URL with a scheme (`https:`, `mailto:`, `tel:`) passes through
 * untouched.
 * `//host` becomes `https://host`.
 *
 * @param href - The URL as stored or resolved.
 * @param baseUrl - The URL of the page the link is on, or the site origin when
 *   the page is not known.
 * @returns The absolute URL, or `undefined` for an empty value, a URL that
 *   can't be parsed, or an in-page anchor, which has no page to belong to once
 *   the markdown leaves it.
 */
export function absoluteUrl(href: string, baseUrl: string): string | undefined {
	const trimmed = href.trim();

	if (!trimmed || trimmed.startsWith('#')) return undefined;
	if (/^[a-z][a-z\d+.-]*:/i.test(trimmed)) {
		return URL.canParse(trimmed) ? trimmed : undefined;
	}

	try {
		return new URL(
			trimmed.startsWith('//') ? `https:${trimmed}` : trimmed,
			baseUrl,
		).href;
	} catch {
		return undefined;
	}
}

/**
 * Where a CMS `link` field points, as an absolute URL: the same resolution
 * `SmartLink` applies, minus file downloads. A link that can carry a file
 * needs its URL passed to `resolveLinkHref` instead (see `docs/llm.md`).
 *
 * @remarks A relative href such as `contact` resolves against the site root:
 * the section serializers are not told which page they are on.
 *
 * @param link - The queried link, with `page` dereferenced.
 * @param siteUrl - The site origin, without a trailing slash.
 * @returns The absolute URL, or `undefined` when the link goes nowhere.
 */
export function linkUrl(
	link:
		| {
				href?: string | null;
				page?: ResolvedDestination | null;
				sectionId?: string | null;
		  }
		| null
		| undefined,
	siteUrl: string,
): string | undefined {
	const href = link ? resolveLinkHref(link, undefined) : undefined;
	return href ? absoluteUrl(href, siteUrl) : undefined;
}
