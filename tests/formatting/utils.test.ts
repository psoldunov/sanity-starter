import { describe, expect, test } from 'bun:test';
import { cn } from '@/lib/utils';

describe('cn', () => {
	test('joins class names', () => {
		expect(cn('a', 'b')).toBe('a b');
	});

	test('drops falsy values', () => {
		expect(cn('a', false, undefined, null, 'b')).toBe('a b');
	});

	test('applies conditional object syntax', () => {
		expect(cn('a', { b: true, c: false })).toBe('a b');
	});

	test('lets a later Tailwind utility win over an earlier conflicting one', () => {
		expect(cn('p-2', 'p-4')).toBe('p-4');
		expect(cn('text-sm text-muted', 'text-foreground')).toBe(
			'text-sm text-foreground',
		);
	});

	test('keeps non-conflicting utilities', () => {
		expect(cn('mt-2', 'mb-4')).toBe('mt-2 mb-4');
	});

	test('merges custom theme tokens against their built-in siblings', () => {
		expect(cn('rounded-lg', 'rounded-theme')).toBe('rounded-theme');
		expect(cn('rounded-theme', 'rounded-none')).toBe('rounded-none');
	});

	test('merges custom colour tokens without an explicit entry', () => {
		expect(cn('bg-white', 'bg-surface')).toBe('bg-surface');
		expect(cn('text-foreground', 'text-accent')).toBe('text-accent');
		expect(cn('border-border', 'border-accent')).toBe('border-accent');
		expect(cn('text-sm', 'text-muted')).toBe('text-sm text-muted');
	});
});
