import {
	PortableText,
	type PortableTextComponents,
	toPlainText,
} from '@portabletext/react';
import SmartImage from '@/components/utility/SmartImage';
import { getTarget } from '@/lib/url';
import type { PublishedPost, SmartImageObject } from '@/types';

/** A `table` block of a post body, as `POST_QUERY` returns it. */
type TableValue = Extract<PublishedPost['content'][number], { _type: 'table' }>;

/** One row of a table. */
type TableRowValue = NonNullable<TableValue['rows']>[number];

/**
 * One row's cells: column headings in the table head, data cells in its body.
 *
 * @param props.row - The queried row.
 * @param props.heading - Whether the row is a header row.
 * @returns The row.
 */
function TableRow({ row, heading }: { row: TableRowValue; heading?: boolean }) {
	const Cell = heading ? 'th' : 'td';

	return (
		<tr className='border-b border-border'>
			{row.cells?.map((cell) => (
				<Cell
					key={cell._key}
					scope={heading ? 'col' : undefined}
					className='py-3 pr-6 text-left align-top last:pr-0 [&>p+p]:mt-2'
				>
					<PortableText value={cell.content ?? []} components={components} />
				</Cell>
			))}
		</tr>
	);
}

/**
 * A table that scrolls sideways when it is wider than the column. The scroller
 * takes focus so a keyboard can scroll it.
 *
 * @remarks With column headings it is a region named after them. Without, it is
 * only a group: two regions with one name are indistinguishable landmarks.
 *
 * @param props.value - The queried block.
 * @returns The table, or `null` without rows.
 */
function Table({ value }: { value: TableValue }) {
	const rows = value.rows ?? [];
	if (rows.length === 0) return null;

	const headerCount = value.headerRows ?? 1;
	const header = rows.slice(0, headerCount);
	const name = (header[0]?.cells ?? [])
		.map((cell) => toPlainText(cell.content ?? []))
		.filter(Boolean)
		.join(', ');

	return (
		// biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles the element can have take a name
		<div
			className='overflow-x-auto'
			role={name ? 'region' : 'group'}
			aria-label={name ? `Table: ${name}` : 'Table'}
			tabIndex={0}
		>
			<table className='w-full border-collapse'>
				{header.length > 0 && (
					<thead>
						{header.map((row) => (
							<TableRow key={row._key} row={row} heading />
						))}
					</thead>
				)}
				<tbody>
					{rows.slice(headerCount).map((row) => (
						<TableRow key={row._key} row={row} />
					))}
				</tbody>
			</table>
		</div>
	);
}

/**
 * Portable Text renderer configuration.
 *
 * Block-level typography lives in the `.prose-content` class rather than here,
 * so this stays a mapping from Portable Text types to elements. Only the cases
 * that genuinely need a component — images, tables and marks — are overridden.
 */
const components: PortableTextComponents = {
	types: {
		table: Table,
		contentImage: ({ value }: { value: SmartImageObject }) => {
			if (!value?.asset) return null;

			return (
				<figure>
					<SmartImage
						image={value}
						sizes='(min-width: 768px) 720px, 100vw'
						className='h-auto w-full rounded-theme'
					/>
					{value.caption && <figcaption>{value.caption}</figcaption>}
				</figure>
			);
		},
	},
	marks: {
		sup: ({ children }) => <sup>{children}</sup>,
		sub: ({ children }) => <sub>{children}</sub>,
		link: ({ value, children }) => {
			const href: string = value?.href ?? '';
			const target = getTarget(href);

			return (
				<a
					href={href}
					target={target}
					rel={target === '_blank' ? 'noopener noreferrer' : undefined}
				>
					{children}
				</a>
			);
		},
	},
};

/**
 * Renders Portable Text.
 *
 * @param props.value - A Portable Text block array, e.g. an FAQ answer.
 * @returns The rendered content, or `null` when there is none.
 */
export default function RichText({ value }: { value: unknown }) {
	if (!Array.isArray(value) || value.length === 0) {
		return null;
	}

	return (
		<div className='prose-content'>
			{/* biome-ignore lint/suspicious/noExplicitAny: Portable Text blocks are
			    structurally typed by TypeGen per-field; the renderer accepts the
			    generic block array shape. */}
			<PortableText value={value as any} components={components} />
		</div>
	);
}
