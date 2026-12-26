import { expect, test } from 'bun:test';
import { firstText } from '@/lib/text';

test('a blank description falls through to the next one', () => {
	expect(firstText('   ', null, ' Latest articles ', 'Site')).toBe(
		'Latest articles',
	);
	expect(firstText(undefined, '', ' \n')).toBeUndefined();
});
