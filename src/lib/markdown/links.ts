import { resolveLinkHref } from '@/lib/links';
import type { ResolvedDestination } from '@/types';

/**
 * Makes a site URL absolute. Markdown is read away from the page it came from,
 * so a bare `/about` or `contact` would point nowhere.
 *
 * For a CMS `link` field, use `linkUrl`, which resolves it first.
 *
 * `//host` is another site, protocol-relative, so it passes through, as a URL
 * with a scheme (`https:`, `mailto:`, `tel:`) does.
 *
 * @remarks A relative path such as `contact` resolves against the site root:
 * the serializers are not told which page they are on.
 *
 * @param href - The URL as stored or resolved.
 * @param siteUrl - The site origin, without a trailing slash.
 * @returns The absolute URL, or `undefined` for an empty value or an in-page
 *   anchor, which has no page to belong to once the markdown leaves it.
 */
export function absoluteUrl(href: string, siteUrl: string): string | undefined {
	const trimmed = href.trim();

	if (!trimmed || trimmed.startsWith('#')) return undefined;
	if (/^(\/\/|[a-z][a-z\d+.-]*:)/i.test(trimmed)) return trimmed;
	if (trimmed.startsWith('/')) return `${siteUrl}${trimmed}`;

	return new URL(trimmed, `${siteUrl}/`).href;
}

/**
 * Where a CMS `link` field points, as an absolute URL: the same resolution
 * `SmartLink` applies, minus file downloads. A link that can carry a file
 * needs its URL passed to `resolveLinkHref` instead (see `docs/llm.md`).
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
