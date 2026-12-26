import { describe, expect, test } from 'bun:test';
import { resolveTypedAddress } from '@/lib/links';
import { appendPreservedSlug, resolveRedirect } from '@/lib/redirects';

/**
 * A rule as `REDIRECT_QUERY` returns it, with a typed destination.
 *
 * @param destinationUrl - The typed address.
 * @returns The candidate list `resolveRedirect` takes.
 */
const typed = (destinationUrl: string) =>
	[
		{
			route: '/old',
			matchType: 'exact',
			preserveSlug: null,
			statusCode: 307,
			destination: null,
			destinationUrl,
		},
	] satisfies Parameters<typeof resolveRedirect>[0];

describe('a typed destination', () => {
	test('keeps a query and an external https address', () => {
		for (const address of [
			'/contact?topic=support',
			'/posts?page=2',
			'https://example.com/terms/',
		]) {
			expect(resolveRedirect(typed(address), '/old')).toEqual({
				url: address,
				statusCode: 307,
			});
		}
	});

	// SECURITY: the open-redirect guard at request time. `followRedirect`
	// (src/sanity/lib/followRedirect.ts) and the markdown route send whatever
	// `resolveRedirect` returns, and an API write skips Studio validation.
	test('refuses everything but a same-site path or an https URL', () => {
		for (const address of [
			'//evil.com',
			'/\\evil.com',
			'\\\\evil.com',
			'/a/..//evil.com',
			'/.//evil.com',
			'/%2e%2e//evil.com',
			'javascript:alert(1)',
			'JavaScript:alert(1)',
			'data:text/html,x',
			'http://evil.com',
			'https:evil.com',
			'https:/evil.com',
			'https:///evil.com',
			'https://example.com@evil.com/',
			'https://evil.com\\@example.com',
			'https://',
			'evil.com',
			' /contact',
			'/contact ',
			'/\t/evil.com',
			'/\n/evil.com',
			'/a\r\nSet-Cookie: x',
			'/\u0000/evil.com',
			'/\u200b/evil.com',
			' https://evil.com',
			'',
		]) {
			expect(resolveTypedAddress(address)).toBeUndefined();
			expect(resolveRedirect(typed(address), '/old')).toBeUndefined();
		}
	});

	test('encodes what a Location header cannot carry', () => {
		expect(resolveTypedAddress('/café?q=ü')).toBe('/caf%C3%A9?q=%C3%BC');
	});

	test('carries a preserved path onto an external address, same host', () => {
		expect(
			appendPreservedSlug('https://example.com/', '/docs', '/docs/a'),
		).toBe('https://example.com/a');
		expect(
			appendPreservedSlug(
				'https://example.com?x=1',
				'/docs',
				'/docs//evil.com',
			),
		).toBe('https://example.com//evil.com?x=1');
	});
});
