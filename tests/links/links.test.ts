import { describe, expect, test } from 'bun:test';
import {
	documentPath,
	hasDestination,
	isSafeInternalPath,
	resolveDestinationUrl,
	resolveLinkHref,
	resolveLinkRel,
} from '@/lib/links';
import type { ResolvedDestination } from '@/types';

/**
 * Builds a destination in the shape `INTERNAL_DESTINATION_PROJECTION` returns.
 *
 * @param destination - Partial destination fields to include.
 * @returns A destination object cast to the projected type.
 */
function destination(
	destination: Record<string, unknown>,
): ResolvedDestination {
	return destination as unknown as ResolvedDestination;
}

describe('isSafeInternalPath', () => {
	test('accepts same-origin absolute paths', () => {
		expect(isSafeInternalPath('/')).toBe(true);
		expect(isSafeInternalPath('/about')).toBe(true);
		expect(isSafeInternalPath('/posts/hello-world')).toBe(true);
	});

	test('rejects protocol-relative paths', () => {
		// SECURITY: both start with '/', so a bare prefix check would let them
		// through to `redirect()` in src/app/(site)/[[...slug]]/page.tsx.
		expect(isSafeInternalPath('//evil.com')).toBe(false);
		expect(isSafeInternalPath('//evil.com/path')).toBe(false);
	});

	test('rejects backslash-escaped protocol-relative paths', () => {
		expect(isSafeInternalPath('/\\evil.com')).toBe(false);
	});

	test('rejects paths carrying tab, LF or CR', () => {
		// SECURITY: browsers strip these characters from a Location URL, so
		// '/\t/evil.com' is followed as '//evil.com'. Guards the `redirect()` call
		// in src/app/(site)/[[...slug]]/page.tsx.
		expect(isSafeInternalPath('/\t/evil.com')).toBe(false);
		expect(isSafeInternalPath('/\n/evil.com')).toBe(false);
		expect(isSafeInternalPath('/\r/evil.com')).toBe(false);
		expect(isSafeInternalPath('/about\t')).toBe(false);
	});

	test('rejects absolute URLs and relative paths', () => {
		expect(isSafeInternalPath('https://evil.com')).toBe(false);
		expect(isSafeInternalPath('about')).toBe(false);
		expect(isSafeInternalPath('')).toBe(false);
	});
});

describe('hasDestination', () => {
	test('is true for a document reference', () => {
		expect(hasDestination({ reference: { _ref: 'abc123' } })).toBe(true);
	});

	test('is true for a static path', () => {
		expect(hasDestination({ staticPath: '/contact' })).toBe(true);
	});

	test('is false when empty or partially filled', () => {
		expect(hasDestination(undefined)).toBe(false);
		expect(hasDestination({})).toBe(false);
		expect(hasDestination({ reference: {} })).toBe(false);
		expect(hasDestination({ staticPath: '' })).toBe(false);
	});
});

describe('resolveDestinationUrl', () => {
	test('resolves a static path', () => {
		expect(resolveDestinationUrl(destination({ staticPath: '/contact' }))).toBe(
			'/contact',
		);
	});

	test('refuses a static path that would leave the origin', () => {
		expect(
			resolveDestinationUrl(destination({ staticPath: '//evil.com' })),
		).toBeUndefined();
		expect(
			resolveDestinationUrl(destination({ staticPath: 'https://evil.com' })),
		).toBeUndefined();
	});

	test('resolves a page reference to its route', () => {
		const result = resolveDestinationUrl(
			destination({ reference: { _type: 'page', route: '/about' } }),
		);
		expect(result).toBe('/about');
	});

	test('refuses a page route that would leave the origin', () => {
		// SECURITY: a page route feeds `redirect()` in
		// src/app/(site)/[[...slug]]/page.tsx, so an off-origin route stored on a
		// page document (Studio validation is not enforced on API writes) must not
		// resolve. Do not relax this without reading that call site.
		expect(
			resolveDestinationUrl(
				destination({ reference: { _type: 'page', route: '//evil.com' } }),
			),
		).toBeUndefined();
		expect(
			resolveDestinationUrl(
				destination({ reference: { _type: 'page', route: '/\\evil.com' } }),
			),
		).toBeUndefined();
		expect(
			resolveDestinationUrl(
				destination({
					reference: { _type: 'page', route: 'https://evil.com' },
				}),
			),
		).toBeUndefined();
	});

	test('refuses an unsafe page route even with a section anchor', () => {
		// SECURITY: the anchor must not be a way to smuggle a rejected route
		// through to the href in src/components/utility/SmartLink.tsx.
		expect(
			resolveDestinationUrl(
				destination({ reference: { _type: 'page', route: '//evil.com' } }),
				'team',
			),
		).toBeUndefined();
	});

	test('appends a section anchor to a page route', () => {
		const result = resolveDestinationUrl(
			destination({ reference: { _type: 'page', route: '/about' } }),
			'team',
		);
		expect(result).toBe('/about#team');
	});

	test('resolves a linkable document to its base path plus slug', () => {
		const result = resolveDestinationUrl(
			destination({ reference: { _type: 'post', slug: 'hello-world' } }),
		);
		expect(result).toBe('/posts/hello-world');
	});

	test('refuses a document slug that would climb out of its base path', () => {
		// SECURITY: a Sanity slug is one path segment; a stored slash lets
		// `basePath + slug` resolve somewhere else entirely, and the result feeds
		// `redirect()` in src/app/(site)/[[...slug]]/page.tsx. Studio validation
		// is advisory and not enforced on API writes.
		expect(
			resolveDestinationUrl(
				destination({ reference: { _type: 'post', slug: '../../evil' } }),
			),
		).toBeUndefined();
		expect(
			resolveDestinationUrl(
				destination({ reference: { _type: 'post', slug: '/evil.com' } }),
			),
		).toBeUndefined();
	});

	test('ignores a section anchor on a non-page reference', () => {
		const result = resolveDestinationUrl(
			destination({ reference: { _type: 'post', slug: 'hello-world' } }),
			'team',
		);
		expect(result).toBe('/posts/hello-world');
	});

	test('returns undefined for an unregistered document type', () => {
		const result = resolveDestinationUrl(
			destination({ reference: { _type: 'author', slug: 'jane' } }),
		);
		expect(result).toBeUndefined();
	});

	test('returns undefined when there is nothing to resolve', () => {
		expect(resolveDestinationUrl(undefined)).toBeUndefined();
		expect(resolveDestinationUrl(destination({}))).toBeUndefined();
		expect(
			resolveDestinationUrl(destination({ reference: { _type: 'page' } })),
		).toBeUndefined();
	});
});

describe('resolveLinkHref', () => {
	test('a file download beats every other destination', () => {
		expect(
			resolveLinkHref(
				{
					href: 'https://example.com',
					page: destination({ staticPath: '/x' }),
				},
				'https://cdn.sanity.io/files/a/b/doc.pdf',
			),
		).toBe('https://cdn.sanity.io/files/a/b/doc.pdf');
	});

	test('an external URL beats an internal destination', () => {
		expect(
			resolveLinkHref(
				{
					href: 'https://example.com',
					page: destination({ staticPath: '/contact' }),
				},
				undefined,
			),
		).toBe('https://example.com');
	});

	test('falls back to the internal destination', () => {
		expect(
			resolveLinkHref(
				{ page: destination({ staticPath: '/contact' }) },
				undefined,
			),
		).toBe('/contact');
	});

	test('an unsafe internal destination resolves to nothing', () => {
		// SECURITY: src/components/utility/SmartLink.tsx renders null rather than
		// an href when this returns undefined.
		expect(
			resolveLinkHref(
				{ page: destination({ staticPath: '//evil.com' }) },
				undefined,
			),
		).toBeUndefined();
	});

	test('an empty link resolves to nothing', () => {
		expect(resolveLinkHref({}, undefined)).toBeUndefined();
	});
});

describe('resolveLinkRel', () => {
	test('a new-tab link gets noopener noreferrer', () => {
		// SECURITY: without it, a page opened by
		// src/components/utility/SmartLink.tsx can reach back through
		// window.opener.
		expect(
			resolveLinkRel({ target: '_blank', rel: undefined, linkRel: undefined }),
		).toBe('noopener noreferrer');
	});

	test('the CMS value wins over the default', () => {
		expect(
			resolveLinkRel({ target: '_blank', rel: undefined, linkRel: 'noopener' }),
		).toBe('noopener');
	});

	test('an explicit prop wins over everything', () => {
		expect(
			resolveLinkRel({
				target: '_blank',
				rel: 'nofollow',
				linkRel: 'noopener',
			}),
		).toBe('nofollow');
	});

	test('a same-tab link keeps a rel the editor set', () => {
		expect(
			resolveLinkRel({
				target: undefined,
				rel: undefined,
				linkRel: 'nofollow',
			}),
		).toBe('nofollow');
		expect(
			resolveLinkRel({
				target: undefined,
				rel: 'sponsored',
				linkRel: 'nofollow',
			}),
		).toBe('sponsored');
	});

	test('a same-tab link with no rel anywhere gets none', () => {
		expect(
			resolveLinkRel({ target: undefined, rel: undefined, linkRel: undefined }),
		).toBeUndefined();
		expect(
			resolveLinkRel({ target: undefined, rel: undefined, linkRel: null }),
		).toBeUndefined();
	});
});

describe('documentPath', () => {
	test('builds the index path of a registered type', () => {
		expect(documentPath('post')).toBe('/posts');
	});

	test('builds a document path from the registry base path', () => {
		expect(documentPath('post', 'hello-world')).toBe('/posts/hello-world');
	});

	test('throws for a type that is not registered', () => {
		expect(() => documentPath('widget', 'x')).toThrow(
			'not registered in LINKABLE_DOCUMENTS',
		);
	});
});
