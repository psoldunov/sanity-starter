import { SettingsIcon } from 'lucide-react';
import { defineField, defineType } from 'sanity';

/**
 * The blog index page, a singleton: the copy and SEO fields `/posts` renders
 * around the post list. The layout and the list belong to the route.
 *
 * Until it is published, the site shows the defaults in `BLOG_INDEX`
 * (`src/config/index.ts`).
 */
const blogPage = defineType({
	name: 'blogPage',
	title: 'Blog Page',
	type: 'document',
	icon: SettingsIcon,
	groups: [
		{ name: 'general', title: 'General', default: true },
		{ name: 'seo', title: 'SEO & Metadata' },
	],
	fields: [
		defineField({
			name: 'title',
			title: 'Title',
			type: 'string',
			group: 'general',
			description: 'Heading at the top of the blog page',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'description',
			title: 'Description',
			type: 'text',
			group: 'general',
			rows: 3,
			description: 'Shown under the heading. Leave empty to show none.',
		}),
		defineField({
			name: 'metaTitle',
			title: 'Meta Title',
			type: 'string',
			group: 'seo',
			description: 'Overrides the title in search results and social cards',
		}),
		defineField({
			name: 'metaDescription',
			title: 'Meta Description',
			type: 'text',
			group: 'seo',
			rows: 3,
			description:
				'Overrides the description in search results and social cards',
		}),
		defineField({
			name: 'ogImage',
			title: 'Open Graph Image',
			type: 'image',
			group: 'seo',
			description: 'Overrides the site-wide image for social previews',
			options: { accept: 'image/webp, image/png, image/jpeg, image/avif' },
		}),
	],
	preview: {
		prepare() {
			return { title: 'Blog Settings' };
		},
	},
});

export default blogPage;
