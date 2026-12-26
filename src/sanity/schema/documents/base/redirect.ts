import { orderRankField } from '@sanity/orderable-document-list';
import { ShuffleIcon } from 'lucide-react';
import { defineField, defineType } from 'sanity';
import { hasDestination, resolveTypedAddress } from '@/lib/links';
import { validateRedirectRoute } from '@/sanity/lib/validations';
import type { InternalDestinationValue } from '@/types';

const redirect = defineType({
	name: 'redirect',
	title: 'Redirect',
	type: 'document',
	icon: ShuffleIcon,
	fields: [
		defineField({
			name: 'route',
			title: 'Old address',
			description:
				'The address that should stop working, e.g. /old-page. Do not add /*.',
			type: 'slug',
			options: {
				/**
				 * The built-in check is per document type, which would reject an
				 * `exact` and a `prefix` rule sharing a route. `validateRedirectRoute`
				 * runs the matchType-aware check instead.
				 */
				isUnique: () => true,
			},
			validation: (rule) => rule.required().custom(validateRedirectRoute),
		}),
		defineField({
			name: 'matchType',
			title: 'Which addresses',
			description:
				'“Only this one” matches the address and nothing else. “Everything beneath” matches /work/kast for /work, but not /work itself, which needs its own redirect.',
			type: 'string',
			initialValue: 'exact',
			options: {
				list: [
					{ title: 'Only this one', value: 'exact' },
					{ title: 'Everything beneath it', value: 'prefix' },
				],
				layout: 'dropdown',
			},
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'preserveSlug',
			title: 'Keep the rest of the address',
			description:
				'Adds what follows the old address to the new one, so /work/kast lands on /projects/kast. Leave off to send them all to one page.',
			type: 'boolean',
			initialValue: false,
			hidden: ({ parent }) => parent?.matchType !== 'prefix',
		}),
		defineField({
			name: 'destination',
			title: 'Send visitors to',
			type: 'internalDestination',
			hidden: ({ parent, value }) =>
				Boolean(parent?.destinationUrl) && !hasDestination(value),
			validation: (rule) =>
				rule.custom(
					(value: InternalDestinationValue | undefined, { document }) => {
						if (hasDestination(value) === Boolean(document?.destinationUrl)) {
							return 'Choose a destination or type an address, one of the two';
						}
						return true;
					},
				),
		}),
		defineField({
			name: 'destinationUrl',
			title: 'Or type the address',
			description:
				'For what the picker cannot say: a page with a filter, such as /contact?topic=support, or another website, such as https://example.com/terms/.',
			type: 'string',
			hidden: ({ parent, value }) =>
				!value && hasDestination(parent?.destination),
			validation: (rule) =>
				rule.custom((value: string | undefined) =>
					!value || resolveTypedAddress(value)
						? true
						: 'Type a path starting with a single /, or a full https:// address, without spaces',
				),
		}),
		defineField({
			name: 'statusCode',
			title: 'Type',
			description:
				'Permanent passes the old address’s search ranking on. Use temporary only while the old address is coming back.',
			type: 'number',
			initialValue: 308,
			options: {
				list: [
					{ title: 'Permanent (usual)', value: 308 },
					{ title: 'Temporary', value: 307 },
				],
				layout: 'radio',
			},
			validation: (rule) => rule.required(),
		}),
		orderRankField({ type: 'redirect' }),
	],
	preview: {
		select: {
			route: 'route',
			matchType: 'matchType',
			preserveSlug: 'preserveSlug',
			statusCode: 'statusCode',
			destinationRoute: 'destination.reference.route.current',
			destinationSlug: 'destination.reference.slug.current',
			staticPath: 'destination.staticPath',
			destinationUrl: 'destinationUrl',
		},
		prepare({
			route,
			matchType,
			preserveSlug,
			statusCode,
			destinationRoute,
			destinationSlug,
			staticPath,
			destinationUrl,
		}) {
			const destination =
				destinationUrl ||
				staticPath ||
				destinationRoute ||
				destinationSlug ||
				'No destination';
			const isPrefix = matchType === 'prefix';
			const source = isPrefix ? `${route?.current ?? ''}/*` : route?.current;
			const target =
				isPrefix && preserveSlug ? `${destination}/*` : destination;

			return {
				title: source || 'No route',
				subtitle: `→ ${target} · ${statusCode === 307 ? 'Temporary' : 'Permanent'}`,
			};
		},
	},
});

export default redirect;
