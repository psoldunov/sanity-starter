import { describe, expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PAGE_QUERY } from '@/sanity/lib/queries';

/**
 * @file Every section folder's `fragment.ts` must reach `PAGE_QUERY`. `bun run
 * sections:gen` joins them into `SECTION_FRAGMENTS`, which `PAGE_QUERY`
 * interpolates. Break either half (a folder added without a regenerate, or the
 * `${SECTION_FRAGMENTS}` interpolation dropped) and nothing fails: the section
 * type-checks, the page builds, and the section falls through to the bare
 * `sections[] { ... }` projection, reaching its component with images as
 * unresolved references and links as bare `_ref`s. It renders blank on the live
 * site with no error anywhere.
 *
 * The test reads the folders directly rather than the generated registry, so a
 * stale registry fails here too. It needs no edit when a section is added. An
 * empty scan fails as well, or a moved folder would leave the test passing.
 *
 * A non-string export fails because TypeGen resolves `${CONST}` only when the
 * referent is a plain template literal: a fragment turned into a function
 * silently stops being projected. A fragment copied from a sibling and left
 * with the sibling's `_type` is interpolated but never matches: its own section
 * renders unresolved and the sibling is projected twice. That check accepts any
 * spelling GROQ does (either quote style, any whitespace around the operators),
 * so a correctly wired fragment cannot fail on formatting alone.
 */

const SECTION_NAMES = readdirSync(
	join(import.meta.dir, '..', '..', 'src', 'sections'),
	{ withFileTypes: true },
)
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name);

const SECTION_FRAGMENTS: [string, unknown][] = await Promise.all(
	SECTION_NAMES.map(
		async (name): Promise<[string, unknown]> => [
			name,
			(await import(`@/sections/${name}/fragment`)).fragment,
		],
	),
);

describe('PAGE_QUERY', () => {
	test('interpolates every section folder fragment', () => {
		expect(SECTION_FRAGMENTS.length).toBeGreaterThan(0);

		const missing = SECTION_FRAGMENTS.filter(
			([, fragment]) =>
				typeof fragment !== 'string' || !PAGE_QUERY.includes(fragment),
		).map(([name]) => name);

		expect(missing).toEqual([]);
	});

	test("guards each fragment on its own folder's `_type`", () => {
		const mismatched = SECTION_FRAGMENTS.filter(([name, fragment]) => {
			if (typeof fragment !== 'string') return true;
			const guard = new RegExp(`_type\\s*==\\s*["']${name}["']\\s*=>`);
			return !guard.test(fragment);
		}).map(([name]) => name);

		expect(mismatched).toEqual([]);
	});
});
