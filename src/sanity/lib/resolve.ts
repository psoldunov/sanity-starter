import { defineDocuments, defineLocations } from 'sanity/presentation';
import { LINKABLE_DOCUMENTS } from '@/config/linkables';
import { documentPath } from '@/lib/links';

export const locations = {
	page: defineLocations({
		select: {
			title: 'title',
			route: 'route',
		},
		resolve: (doc) => ({
			locations: [
				{
					title: doc?.title,
					href: doc?.route?.current,
				},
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
	...LINKABLE_DOCUMENTS.map(({ type, basePath, slugField }) => ({
		route: `${basePath}/:slug`,
		filter: `_type == ${JSON.stringify(type)} && ${slugField} == $slug`,
	})),
	{
		route: '{:slug(.*)}',
		filter: `_type == "page" && route.current == $slug`,
	},
]);
