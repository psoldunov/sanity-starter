import { expect, test } from 'bun:test';
import { createRateLimit } from '@/lib/rateLimit';

test('a key is refused past the limit until the window slides past', () => {
	// SECURITY: Bounds outbound writes within one server instance.
	const allow = createRateLimit(2, 1000);
	expect(allow('a', 0)).toBe(true);
	expect(allow('a', 500)).toBe(true);
	expect(allow('a', 999)).toBe(false);
	expect(allow('b', 999)).toBe(true);
	expect(allow('a', 1001)).toBe(true);
	expect(allow('a', 1002)).toBe(false);
});
