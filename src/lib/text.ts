/**
 * The first value that holds more than whitespace. The Studio stores text as
 * typed, so a field of spaces is truthy: with `||` it would win the fallback
 * and show nothing.
 *
 * @param values - Candidates, in order of preference.
 * @returns The trimmed text, or `undefined` when every value is blank.
 */
export function firstText(
	...values: (string | null | undefined)[]
): string | undefined {
	return values.find((value) => value?.trim())?.trim();
}
