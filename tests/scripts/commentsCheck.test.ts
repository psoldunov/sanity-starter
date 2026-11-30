import { describe, expect, test } from 'bun:test';
import { bannedComments } from '../../scripts/comments-check';

/**
 * The lines `bannedComments` reports for a source.
 *
 * @param source - The source text.
 * @param file - The path that picks the parser and the test exemption.
 * @returns The 1-based lines, in order.
 */
function lines(source: string, file = 'src/a.tsx'): number[] {
	return bannedComments(file, source);
}

describe('bannedComments', () => {
	test('reports line, block, trailing and JSX comments', () => {
		const source = [
			'// why',
			'const a = 1; // trailing',
			'/* block */',
			'const b = <p>{/* jsx */}</p>;',
		].join('\n');
		expect(lines(source)).toEqual([1, 2, 3, 4]);
	});

	test('does not mistake strings, templates, regexes or JSX text for comments', () => {
		const source =
			'const a = ["https://x.dev", `// text /* */`, /\\/\\/ x/, <p>// text</p>];';
		expect(lines(source)).toEqual([]);
	});

	test('allows doc comments on declarations, fields and nested functions', () => {
		const source = [
			'/** @file Module. */',
			'/** Type. */',
			'export type A = {',
			'	/** Field. */',
			'	b: string;',
			'};',
			'/** Constant. */',
			'const c = {',
			'	/** Field. */',
			'	d: 1,',
			'};',
			'/** Function. */',
			'export default function e() {',
			'	/** Nested. */',
			'	const f = () => c;',
			'	/** Wrapped. */',
			'	const g = useCallback(() => f, []);',
			'	return g;',
			'}',
		].join('\n');
		expect(lines(source)).toEqual([]);
	});

	test('reports a doc comment that sits on no declaration', () => {
		const source = [
			'/** Floating. */',
			'/** Function. */',
			'function a() {',
			'	/** Local. */',
			'	const b = 1;',
			'	/** @file Not a module doc. */',
			'	return { /** Field. */ b };',
			'}',
			'/** Statement. */',
			'a();',
		].join('\n');
		expect(lines(source)).toEqual([1, 4, 6, 7, 9]);
	});

	test('allows directives, licences and shortcuts, also under a doc comment', () => {
		const source = [
			'/// <reference types="bun" />',
			'/*! @license MIT */',
			'/** Function. */',
			'// fallow-ignore-next-line unused-export',
			'export function a() {',
			'	// @ts-expect-error upstream types lag',
			'	// shortcut: one page only, page it when the list grows',
			'	return /* @__PURE__ */ b();',
			'}',
		].join('\n');
		expect(lines(source, 'src/a.ts')).toEqual([]);
	});

	test('allows a SECURITY block in tests only', () => {
		const source = [
			'// SECURITY: guards redirect()',
			'// in page.tsx.',
			'',
			'// why',
			'a();',
		].join('\n');
		expect(lines(source, 'tests/a.test.ts')).toEqual([4]);
		expect(lines(source, 'src/a.ts')).toEqual([1, 2, 4]);
	});

	test('in shell, allows the header and function docs only', () => {
		const source = [
			'#!/bin/sh',
			'# Header.',
			'',
			'# why',
			'cat <<EOF',
			'# text',
			'EOF',
			'# Function.',
			'build() {',
			'	# why',
			'	true',
			'}',
		].join('\n');
		expect(lines(source, 'scripts/a.sh')).toEqual([4, 10]);
	});

	test('refuses a file it cannot parse', () => {
		expect(() => lines('const = ;')).toThrow('src/a.tsx');
	});
});
