import { describe, expect, test } from 'bun:test';
import {
	appendPreservedSlug,
	canEverMatch,
	normalizeMatchType,
	pickRedirect,
	redirectStatusCode,
} from '@/lib/redirects';

const exact = (route: string) => ({ route, matchType: 'exact' });
const prefix = (route: string) => ({ route, matchType: 'prefix' });

describe('pickRedirect', () => {
	test('an exact route wins over every prefix above it', () => {
		const candidates = [prefix('/work'), exact('/work/kast')];

		expect(pickRedirect(candidates, '/work/kast')).toEqual(exact('/work/kast'));
	});

	test('the longest prefix wins when several apply', () => {
		const candidates = [prefix('/work'), prefix('/work/archive')];

		expect(pickRedirect(candidates, '/work/archive/kast')).toEqual(
			prefix('/work/archive'),
		);
	});

	test('a prefix covers what is beneath it but not the route itself', () => {
		const candidates = [prefix('/work')];

		expect(pickRedirect(candidates, '/work/kast')).toEqual(prefix('/work'));
		expect(pickRedirect(candidates, '/work')).toBeUndefined();
	});

	test('a prefix does not match a route that merely shares its spelling', () => {
		expect(pickRedirect([prefix('/work')], '/workshops')).toBeUndefined();
	});

	test('no candidates and no match both resolve to undefined', () => {
		expect(pickRedirect([], '/work/kast')).toBeUndefined();
		expect(pickRedirect([exact('/news')], '/work/kast')).toBeUndefined();
	});
});

describe('appendPreservedSlug', () => {
	test('carries the path beneath the prefix onto the destination', () => {
		expect(appendPreservedSlug('/projects', '/work', '/work/kast')).toBe(
			'/projects/kast',
		);
		expect(
			appendPreservedSlug('/services', '/service', '/service/branding'),
		).toBe('/services/branding');
	});

	test('a trailing slash on the destination does not double up', () => {
		expect(appendPreservedSlug('/projects/', '/work', '/work/kast')).toBe(
			'/projects/kast',
		);
	});

	test('the path goes before a destination hash or query', () => {
		expect(appendPreservedSlug('/projects#list', '/work', '/work/kast')).toBe(
			'/projects/kast#list',
		);
		expect(appendPreservedSlug('/search/?tab=a', '/work', '/work/kast')).toBe(
			'/search/kast?tab=a',
		);
		// SECURITY: a root destination with a query must still not spell `//host`
		// once the remainder is inserted ahead of the query. The result feeds
		// `redirect()` in `src/app/(site)/[[...slug]]/page.tsx`.
		expect(appendPreservedSlug('/?tab=a', '/work', '/work//evil.com')).toBe(
			undefined,
		);
	});

	test('a root destination keeps the result single-slashed', () => {
		// SECURITY: `/` + `/evil.com` spells `//evil.com`, which a browser reads as
		// a protocol-relative URL to another origin. The result feeds Next's
		// `redirect()` in `src/app/(site)/[[...slug]]/page.tsx`, so collapsing the
		// slash here is what stops an editor's root destination becoming an open
		// redirect. Do not "simplify" this to plain concatenation.
		expect(appendPreservedSlug('/', '/work', '/work/kast')).toBe('/kast');
		expect(appendPreservedSlug('/', '/work', '/work/evil.com')).toBe(
			'/evil.com',
		);
	});

	test('rejects a remainder carrying tab, LF or CR', () => {
		// SECURITY: browsers strip tab/LF/CR from a Location URL, so `/\t/evil.com`
		// is followed as `//evil.com`. A `/en` -> `/` prefix redirect turns the
		// request `/en/%09/evil.com` into exactly that, and the result feeds Next's
		// `redirect()` in `src/app/(site)/[[...slug]]/page.tsx`. Do not drop the
		// control-character check in `isSafeInternalPath`.
		expect(appendPreservedSlug('/', '/en', '/en/\t/evil.com')).toBe(undefined);
		expect(appendPreservedSlug('/', '/en', '/en/\n/evil.com')).toBe(undefined);
		expect(appendPreservedSlug('/', '/en', '/en/\r/evil.com')).toBe(undefined);
		expect(appendPreservedSlug('/x', '/en', '/en/\t/evil.com')).toBe(undefined);
	});

	test('rejects a path that does not sit beneath the route', () => {
		expect(appendPreservedSlug('/projects', '/work', '/workshops')).toBe(
			undefined,
		);
		expect(appendPreservedSlug('/projects', '/work', '/work')).toBe(undefined);
	});
});

describe('redirectStatusCode', () => {
	test('anything that is not an explicit 307 is permanent', () => {
		expect(redirectStatusCode(undefined)).toBe(308);
		expect(redirectStatusCode(null)).toBe(308);
		expect(redirectStatusCode(308)).toBe(308);
		expect(redirectStatusCode(301)).toBe(308);
	});

	test('an explicit 307 is honoured', () => {
		expect(redirectStatusCode(307)).toBe(307);
	});
});

describe('canEverMatch', () => {
	test('a prefix that could never fire is rejected', () => {
		expect(canEverMatch('/', 'prefix')).toBe(false);
		expect(canEverMatch('', 'prefix')).toBe(false);
		expect(canEverMatch(undefined, 'prefix')).toBe(false);
		expect(canEverMatch(null, 'prefix')).toBe(false);
	});

	test('every rule that can still match is left alone', () => {
		expect(canEverMatch('/', 'exact')).toBe(true);
		expect(canEverMatch('/', undefined)).toBe(true);
		expect(canEverMatch('/work', 'prefix')).toBe(true);
		expect(canEverMatch('/work', 'exact')).toBe(true);
	});
});

describe('normalizeMatchType', () => {
	test('an absent or unknown match type reads as exact', () => {
		expect(normalizeMatchType(undefined)).toBe('exact');
		expect(normalizeMatchType(null)).toBe('exact');
		expect(normalizeMatchType('')).toBe('exact');
		expect(normalizeMatchType('nonsense')).toBe('exact');
		expect(normalizeMatchType('exact')).toBe('exact');
	});

	test('only the literal prefix value reads as prefix', () => {
		expect(normalizeMatchType('prefix')).toBe('prefix');
	});
});
