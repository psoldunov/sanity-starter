import { ThLargeIcon } from '@sanity/icons/ThLarge';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { DECORATORS } from '@/sanity/schema/constructors/decorators';

/** One cell: short paragraphs with inline styles and links. */
export const tableCell = defineType({
	name: 'tableCell',
	title: 'Cell',
	type: 'object',
	fields: [
		defineField({
			name: 'content',
			title: 'Content',
			description: 'The text in this cell.',
			type: 'array',
			of: [
				defineArrayMember({
					type: 'block',
					styles: [{ title: 'Normal', value: 'normal' }],
					lists: [],
					marks: { decorators: DECORATORS },
				}),
			],
		}),
	],
});

/** One row of a table. */
export const tableRow = defineType({
	name: 'tableRow',
	title: 'Row',
	type: 'object',
	fields: [
		defineField({
			name: 'cells',
			title: 'Cells',
			description: 'Left to right. Give every row the same number.',
			type: 'array',
			of: [defineArrayMember({ type: 'tableCell' })],
			validation: (rule) => rule.required().min(1),
		}),
	],
});

/**
 * A table, edited in place by the editor's table plugin, which
 * `tablePlugins.ts` binds to these type and field names.
 */
export const table = defineType({
	name: 'table',
	title: 'Table',
	type: 'object',
	icon: ThLargeIcon,
	fields: [
		defineField({
			name: 'headerRows',
			title: 'Header rows',
			description: 'How many rows at the top are column headings.',
			type: 'number',
			initialValue: 1,
			validation: (rule) => rule.integer().min(0).max(2),
		}),
		defineField({
			name: 'rows',
			title: 'Rows',
			description: 'Top to bottom.',
			type: 'array',
			of: [defineArrayMember({ type: 'tableRow' })],
			validation: (rule) => rule.required().min(1),
		}),
	],
});
