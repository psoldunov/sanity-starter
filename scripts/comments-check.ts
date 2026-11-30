/**
 * @file `bun run comments:check` — fails on a comment the policy in `AGENTS.md`
 * (Comments) bans. `bun run lint` runs it after Biome.
 *
 * Every file's limit is zero, so there is no baseline to keep.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { type Comment, parseSync, Visitor } from 'oxc-parser';

/** The tracked files the policy covers. Agent skills are vendored copies. */
const SOURCES = [
	'*.ts',
	'*.tsx',
	'*.mts',
	'*.js',
	'*.jsx',
	'*.mjs',
	'*.cjs',
	'*.sh',
	':!.agents',
	':!.claude',
];

/**
 * Comments that stay anywhere: lint, type and bundler directives, licence
 * headers and `shortcut:` debt markers. Matched against the comment's text
 * without its delimiters. Tests also keep `SECURITY:` blocks.
 */
const KEPT = [
	/^\s*(biome|eslint|oxlint|fallow|react-doctor)-/,
	/^\s*@ts-(expect-error|ignore|nocheck|check)\b/,
	/^\/\s*<(reference|amd-)/,
	/^\s*[#@]__(PURE|NO_SIDE_EFFECTS)__\s*$/,
	/^\s*(webpack|turbopack)[A-Z]\w*:/,
	/^[!*]?\s*(@license|@preserve|Copyright\b|SPDX-)/,
	/^\s*shortcut: /,
];

/**
 * Where a doc comment may sit: the start of every declaration, field and
 * member. Inside a function body, only a nested function counts.
 *
 * @param program - The parsed program.
 * @returns The start offsets.
 */
function documentable(
	program: ReturnType<typeof parseSync>['program'],
): Set<number> {
	const starts = new Set<number>();
	let depth = 0;

	/**
	 * Records a node that may always carry a doc comment.
	 *
	 * @param node - The node.
	 */
	const add = (node: { start: number }): void => {
		starts.add(node.start);
	};

	/**
	 * Records a node that may carry a doc comment outside function bodies.
	 *
	 * @param node - The node.
	 */
	const addOutside = (node: { start: number }): void => {
		if (depth === 0) add(node);
	};

	/** Enters a function. */
	const enter = (): void => {
		depth += 1;
	};

	/** Leaves a function. */
	const leave = (): void => {
		depth -= 1;
	};

	new Visitor({
		VariableDeclaration(node) {
			const init = node.declarations[0]?.init;
			const value = init?.type === 'CallExpression' ? init.arguments[0] : init;
			const isFunction =
				value?.type === 'ArrowFunctionExpression' ||
				value?.type === 'FunctionExpression';
			if (depth === 0 || isFunction) add(node);
		},
		FunctionDeclaration(node) {
			add(node);
			enter();
		},
		'FunctionDeclaration:exit': leave,
		FunctionExpression: enter,
		'FunctionExpression:exit': leave,
		ArrowFunctionExpression: enter,
		'ArrowFunctionExpression:exit': leave,
		Property: addOutside,
		ExportNamedDeclaration: add,
		ExportDefaultDeclaration: add,
		ExportAllDeclaration: add,
		ClassDeclaration: add,
		MethodDefinition: add,
		PropertyDefinition: add,
		TSTypeAliasDeclaration: add,
		TSInterfaceDeclaration: add,
		TSEnumDeclaration: add,
		TSEnumMember: add,
		TSModuleDeclaration: add,
		TSDeclareFunction: add,
		TSPropertySignature: add,
		TSMethodSignature: add,
	}).visit(program);

	return starts;
}

/**
 * Collects the comments that stay wherever they are: those `KEPT` matches and,
 * in tests, each `SECURITY:` line with the lines that continue it.
 *
 * @param file - The file's path.
 * @param source - Its contents.
 * @param comments - Its comments, in order.
 * @returns The comments that stay.
 */
function keptComments(
	file: string,
	source: string,
	comments: Comment[],
): Set<Comment> {
	const isTest = file.startsWith('tests/');
	let inSecurityBlock = false;

	return new Set(
		comments.filter((comment, index) => {
			const gap = source.slice(comments[index - 1]?.end ?? 0, comment.start);
			inSecurityBlock =
				comment.type === 'Line' &&
				(comment.value.startsWith(' SECURITY: ') ||
					(inSecurityBlock && /^\n[ \t]*$/.test(gap)));
			return (
				(isTest && inSecurityBlock) ||
				KEPT.some((rule) => rule.test(comment.value))
			);
		}),
	);
}

/**
 * Finds the banned comments in a TypeScript or JavaScript file.
 *
 * @param file - Its path, which picks the dialect.
 * @param source - Its contents.
 * @returns The 1-based line of each banned comment, in order.
 * @throws {Error} When the file does not parse.
 */
function bannedInScript(file: string, source: string): number[] {
	const { program, comments, errors } = parseSync(file, source);
	if (errors.length > 0) throw new Error(`${file}: ${errors[0].message}`);

	const starts = documentable(program);
	const kept = keptComments(file, source, comments);

	/**
	 * Whether a comment documents the module or the declaration it precedes.
	 *
	 * @param comment - The comment.
	 * @returns `true` for an allowed doc comment.
	 */
	const isDoc = (comment: Comment): boolean => {
		if (comment.type !== 'Block' || !comment.value.startsWith('*')) {
			return false;
		}
		if (/^\*\s*(\*\s*)?@file\b/.test(comment.value)) {
			return !program.body.some(
				({ start, end }) => start < comment.start && comment.end < end,
			);
		}
		let at = comment.end;
		for (;;) {
			at += source.slice(at).search(/\S|$/);
			const next = comments.find(({ start }) => start === at);
			if (!next || !kept.has(next)) return starts.has(at);
			at = next.end;
		}
	};

	return comments
		.filter((comment) => !kept.has(comment) && !isDoc(comment))
		.map(({ start }) => source.slice(0, start).split('\n').length);
}

/**
 * Finds the banned comments in a shell script: every `#` line outside the
 * header block, a block directly above a function, and here-documents.
 *
 * @param source - The script's contents.
 * @returns The 1-based line of each banned comment, in order.
 */
function bannedInShell(source: string): number[] {
	const rows = source.split('\n');
	const header = rows.findIndex((row) => !row.startsWith('#'));
	let heredoc: string | undefined;

	// shortcut: matches whole lines, so trailing comments and `#` lines in multi-line strings are misread; parse the shell once a script needs either
	return rows.flatMap((row, index) => {
		if (heredoc !== undefined) {
			if (row.trim() === heredoc) heredoc = undefined;
			return [];
		}
		if (!/^\s*#/.test(row)) {
			heredoc = /<<-?\s*["']?(\w+)/.exec(row)?.[1];
			return [];
		}
		if (index < header || /^\s*# shortcut: /.test(row)) return [];
		const next = rows.slice(index).find((line) => !/^\s*#/.test(line));
		return /^\s*(function\s+\w+|[\w-]+\s*\(\))/.test(next ?? '')
			? []
			: [index + 1];
	});
}

/**
 * Finds the comments the policy bans.
 *
 * @param file - A repo-relative path; its extension picks the language.
 * @param source - The file's contents.
 * @returns The 1-based line of each banned comment, in order.
 * @throws {Error} When the file does not parse.
 */
export function bannedComments(file: string, source: string): number[] {
	return file.endsWith('.sh')
		? bannedInShell(source)
		: bannedInScript(file, source);
}

if (import.meta.main) {
	const files = execFileSync('git', ['ls-files', '-z', '--', ...SOURCES])
		.toString()
		.split('\0')
		.filter((file) => file !== '' && existsSync(file));
	const found = files.flatMap((file) =>
		bannedComments(file, readFileSync(file, 'utf8')).map(
			(line) => `${file}:${line}`,
		),
	);

	if (found.length > 0) {
		console.error(
			`comments:check: ${found.length} banned comment(s). Move the reason into a doc comment, a named constant or an ADR (AGENTS.md, Comments).\n`,
		);
		for (const place of found) console.error(`  - ${place}`);
		process.exit(1);
	}
}
