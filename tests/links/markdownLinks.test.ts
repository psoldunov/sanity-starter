import { expect, test } from 'bun:test';
import { absoluteUrl } from '@/lib/markdown/links';

const SITE = 'https://example.com';

test('every link that leaves the page comes out usable from the markdown', () => {
	expect(absoluteUrl('contact', SITE)).toBe(`${SITE}/contact`);
	expect(absoluteUrl('../team?tab=a', SITE)).toBe(`${SITE}/team?tab=a`);
	expect(absoluteUrl('/about', SITE)).toBe(`${SITE}/about`);
	for (const href of [
		'https://other.test/a',
		'mailto:a@example.com',
		'tel:+15551234',
		'//other.test/a',
	]) {
		expect(absoluteUrl(href, SITE)).toBe(href);
	}
	expect(absoluteUrl('#top', SITE)).toBeUndefined();
	expect(absoluteUrl('  ', SITE)).toBeUndefined();
});
