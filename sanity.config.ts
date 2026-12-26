import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list';
import {
	FilesIcon,
	NewspaperIcon,
	RssIcon,
	Settings,
	ShuffleIcon,
} from 'lucide-react';
import {
	type AssetSourceResolver,
	defineConfig,
	type SchemaTypeDefinition,
} from 'sanity';
import { presentationTool } from 'sanity/presentation';
import { structureTool } from 'sanity/structure';
import { media, mediaAssetSource } from 'sanity-plugin-media';
import StudioLayout from '@/sanity/components/StudioLayout';
import { apiVersion, dataset, projectId } from '@/sanity/env';
import { locations, mainDocuments } from '@/sanity/lib/resolve';
import schemaTypes from '@/sanity/schema';

/**
 * Document types editors may view but not mutate. Add a `_type` here to make it
 * read-only in the Studio.
 */
const readOnlyTypes = new Set<string>([]);

/** Types that exist exactly once and must not be created, deleted or duplicated. */
const singletonTypes = new Set<string>(['settings', 'blogPage']);

/** The only actions a singleton keeps. */
const singletonActions = new Set<string>([
	'publish',
	'discardChanges',
	'restore',
]);

/**
 * Actions stripped from a read-only type. These are removed, not retained:
 * keeping only this set would leave delete available on a "read-only" type.
 */
const readOnlyBlockedActions = new Set<string>([
	'delete',
	'duplicate',
	'publish',
	'unpublish',
	'restore',
]);

/** Image and file fields offer the media library as their only asset source. */
const mediaOnlyPicker: { assetSources: AssetSourceResolver } = {
	assetSources: (previousAssetSources) =>
		previousAssetSources.filter(
			(assetSource) => assetSource === mediaAssetSource,
		),
};

export default defineConfig({
	name: 'default',
	title: 'Starter Site',
	basePath: '/admin',
	projectId,
	dataset,
	apiVersion,
	ignoreBrowserTokenWarning: true,
	plugins: [
		structureTool({
			/**
			 * The Studio's desk. Posts are not orderable: every site listing sorts
			 * them by `publishedAt`, so a drag order would be ignored. Their list
			 * uses the same order.
			 *
			 * @param S - The structure builder.
			 * @param context - The structure context.
			 * @returns The root list.
			 */
			structure: (S, context) => {
				return S.list()
					.title('Sanity Dashboard')
					.items([
						S.listItem()
							.title('Settings')
							.id('settings')
							.icon(Settings)
							.child(
								S.document()
									.title('Settings')
									.schemaType('settings')
									.id('settings'),
							),
						S.divider(),
						orderableDocumentListDeskItem({
							title: 'Pages',
							type: 'page',
							icon: FilesIcon,
							S,
							context,
						}),
						orderableDocumentListDeskItem({
							title: 'Redirects',
							type: 'redirect',
							icon: ShuffleIcon,
							S,
							context,
						}),
						S.divider(),
						S.listItem()
							.title('Blog')
							.id('blog')
							.icon(RssIcon)
							.child(
								S.list()
									.title('Blog')
									.items([
										S.listItem()
											.title('Settings')
											.id('blogPage')
											.icon(Settings)
											.child(
												S.document()
													.title('Blog Settings')
													.schemaType('blogPage')
													.id('blogPage'),
											),
										S.divider(),
										S.documentTypeListItem('post')
											.title('Posts')
											.icon(NewspaperIcon)
											.child(
												S.documentTypeList('post')
													.title('Posts')
													.defaultOrdering([
														{ field: 'publishedAt', direction: 'desc' },
													]),
											),
									]),
							),
					]);
			},
		}),
		media(),
		presentationTool({
			title: 'Presentation',
			resolve: {
				locations,
				mainDocuments,
			},
			previewUrl: {
				previewMode: {
					enable: '/api/draft-mode/enable',
				},
			},
		}),
	],

	studio: { components: { layout: StudioLayout } },

	form: {
		image: mediaOnlyPicker,
		file: mediaOnlyPicker,
	},

	schema: {
		types: schemaTypes as SchemaTypeDefinition[],
		templates: (templates) =>
			templates.filter(
				({ schemaType }) =>
					!singletonTypes.has(schemaType) && !readOnlyTypes.has(schemaType),
			),
	},

	document: {
		actions: (input, context) => {
			if (singletonTypes.has(context.schemaType)) {
				return input.filter(
					({ action }) => action && singletonActions.has(action),
				);
			}
			if (readOnlyTypes.has(context.schemaType)) {
				return input.filter(
					({ action }) => !action || !readOnlyBlockedActions.has(action),
				);
			}
			return input;
		},
	},
});
