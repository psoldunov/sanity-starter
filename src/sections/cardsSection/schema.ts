import { GridIcon } from 'lucide-react';
import defineImage from '@/sanity/schema/constructors/defineImage';
import defineSection from '@/sanity/schema/constructors/defineSection';
import { countLabel } from '@/sanity/schema/constructors/listHelpers';

const cardsSection = defineSection({
	name: 'cardsSection',
	title: 'Cards Section',
	icon: GridIcon,
	fields: [
		{
			type: 'string',
			name: 'heading',
			title: 'Heading',
			validation: (rule) => rule.required(),
		},
		{
			type: 'array',
			name: 'cards',
			title: 'Cards',
			of: [
				{
					type: 'object',
					name: 'card',
					title: 'Card',
					fields: [
						{
							type: 'string',
							name: 'heading',
							title: 'Heading',
							validation: (rule) => rule.required(),
						},
						{
							type: 'text',
							name: 'paragraph',
							title: 'Paragraph',
							validation: (rule) => rule.required(),
						},
						defineImage({
							title: 'Image',
							validation: (rule) => rule.required(),
							hotspot: true,
						}),
					],
				},
			],
		},
	],
	preview: {
		select: {
			heading: 'heading',
			cards: 'cards',
		},
		/**
		 * Builds the section's row in the Studio.
		 *
		 * @param selection - The fields `select` reads.
		 * @returns The heading and the card count.
		 */
		prepare({ heading, cards }) {
			return {
				title: heading,
				subtitle: countLabel(cards, 'card'),
			};
		},
	},
});

export default cardsSection;
