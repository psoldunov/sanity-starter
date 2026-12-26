/** @file Small helpers for list previews. */

/**
 * Words a preview's item count.
 *
 * @remarks The Studio does not always hand over an array. When a preview
 * selects both an array and a path inside it (`items` and `items.0.title`),
 * Sanity's `observePaths` spreads the array into an object keyed by index, and
 * an empty array gains the key `0` with no value. So an object is counted by
 * its defined values.
 *
 * @param items - The stored array, or that object, if any.
 * @param noun - Singular name of one item.
 * @returns For example `3 cards`, or `0 cards` when the array is missing.
 */
export function countLabel(items: unknown, noun: string): string {
	const count =
		items && typeof items === 'object'
			? Object.values(items).filter((item) => item !== undefined).length
			: 0;
	return `${count} ${count === 1 ? noun : `${noun}s`}`;
}
