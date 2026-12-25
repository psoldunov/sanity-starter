import { ImageIcon } from 'lucide-react';
import defineImage from '@/sanity/schema/constructors/defineImage';
import defineSection from '@/sanity/schema/constructors/defineSection';

const imageTextSection = defineSection({
	name: 'imageTextSection',
	title: 'Image Text Section',
	icon: ImageIcon,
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
	preview: {
		select: {
			heading: 'heading',
			paragraph: 'paragraph',
			image: 'image',
		},
		/**
		 * Builds the section's row in the Studio.
		 *
		 * @param selection - The fields `select` reads.
		 * @returns The heading, paragraph and image.
		 */
		prepare({ heading, paragraph, image }) {
			return {
				title: heading,
				subtitle: paragraph || undefined,
				media: image,
			};
		},
	},
});

export default imageTextSection;
