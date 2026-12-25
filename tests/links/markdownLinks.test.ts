import { expect, test } from 'bun:test';
import { absoluteUrl } from '@/lib/markdown/links';

const SITE = 'https://example.com';

test('every link that leaves the page comes out usable from the markdown', () => {
	expect(absoluteUrl('contact', SITE)).toBe(`${SITE}/contact`);
	expect(absoluteUrl('../team?tab=a', SITE)).toBe(`${SITE}/team?tab=a`);
	expect(absoluteUrl('/about', SITE)).toBe(`${SITE}/about`);
	const post = `${SITE}/posts/one`;
	expect(absoluteUrl('contact', post)).toBe(`${SITE}/posts/contact`);
	expect(absoluteUrl('?tab=a', post)).toBe(`${post}?tab=a`);
	expect(absoluteUrl('/about', post)).toBe(`${SITE}/about`);
	expect(absoluteUrl('//other.test/a', 'http://localhost:3000')).toBe(
		'https://other.test/a',
	);
	for (const href of [
		'https://other.test/a',
		'mailto:a@example.com',
		'tel:+15551234',
		'HTTPS://Other.test/a b',
	]) {
		expect(absoluteUrl(href, SITE)).toBe(href);
	}
	expect(absoluteUrl('#top', SITE)).toBeUndefined();
	expect(absoluteUrl('  ', SITE)).toBeUndefined();
	expect(absoluteUrl('\\\\[', SITE)).toBeUndefined();
	expect(absoluteUrl('https://[', SITE)).toBeUndefined();
});
