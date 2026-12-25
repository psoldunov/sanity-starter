import { describe, expect, test } from 'bun:test';

/** The formatter is built on import, so the zone west of UTC is set first. */
const hostZone = process.env.TZ;
process.env.TZ = 'America/Los_Angeles';
const { formatPostDate } = await import('@/lib/date');
process.env.TZ = hostZone ?? 'Etc/UTC';

describe('formatPostDate', () => {
	test('formats an ISO timestamp', () => {
		expect(formatPostDate('2026-03-14T10:30:00Z')).toBe('March 14, 2026');
	});

	test('formats in UTC regardless of the host timezone', () => {
		expect(formatPostDate('2026-03-14T02:00:00Z')).toBe('March 14, 2026');
	});

	test('returns an empty string for missing values', () => {
		expect(formatPostDate(null)).toBe('');
		expect(formatPostDate(undefined)).toBe('');
		expect(formatPostDate('')).toBe('');
	});

	test('returns an empty string rather than "Invalid Date"', () => {
		expect(formatPostDate('not-a-date')).toBe('');
	});
});
