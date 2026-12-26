import { defineDocuments, defineLocations } from 'sanity/presentation';
import { BLOG_INDEX } from '@/config';
import { LINKABLE_DOCUMENTS } from '@/config/linkables';
import { documentPath } from '@/lib/links';

/**
 * Where Presentation shows each document: a page at its route, the blog page
 * at the blog index, and every `LINKABLE_DOCUMENTS` type at its public URL.
 *
 * A page without a route and a linkable document without a slug get no
 * location. A draft has no slug
 * until the title generates one, and `documentPath` returns the index path for
 * an empty slug, so an unguarded location would have that draft claim the
 * index (`/posts`) as its own and highlight it.
 */
export const locations = {
	page: defineLocations({
		select: {
			title: 'title',
			route: 'route',
		},
		resolve: (doc) => {
			const href = doc?.route?.current;
			return { locations: href ? [{ title: doc?.title, href }] : [] };
		},
	}),

	blogPage: defineLocations({
		select: { title: 'title' },
		resolve: (doc) => ({
			locations: [
				{ title: doc?.title || BLOG_INDEX.title, href: documentPath('post') },
			],
		}),
	}),

	...Object.fromEntries(
		LINKABLE_DOCUMENTS.map(({ type, titleField, slugField }) => {
			const isSlugObject = slugField.endsWith('.current');
			return [
				type,
				defineLocations({
					select: {
						title: titleField,
						slug: isSlugObject
							? slugField.slice(0, -'.current'.length)
							: slugField,
					},
					resolve: (doc) => {
						const slug = isSlugObject ? doc?.slug?.current : doc?.slug;
						return {
							locations:
								typeof slug === 'string' && slug
									? [{ title: doc?.title, href: documentPath(type, slug) }]
									: [],
						};
					},
				}),
			];
		}),
	),
};

export const mainDocuments = defineDocuments([
	{
		route: documentPath('post'),
		filter: `_type == "blogPage"`,
	},
	...LINKABLE_DOCUMENTS.map(({ type, basePath, slugField }) => ({
		route: `${basePath}/:slug`,
		filter: `_type == ${JSON.stringify(type)} && ${slugField} == $slug`,
	})),
	{
		route: '{:slug(.*)}',
		filter: `_type == "page" && route.current == $slug`,
	},
]);
