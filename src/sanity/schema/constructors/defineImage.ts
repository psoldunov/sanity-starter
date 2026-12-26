import { defineField } from 'sanity';
import type { DefineImageOptions } from './types';

/**
 * Sub-field names that would duplicate the media library's `altText`.
 * See `.agents/rules/alt-text.md`.
 */
const ALT_FIELD_NAME = /^(alt|altText|alternativeText)$/i;

/**
 * Defines a Sanity image field with common configuration.
 * Configures accepted formats, LQIP metadata, and optional hotspot.
 * Alt text is provided by the Sanity media plugin on the asset document,
 * never added as a field here, so an alt sub-field is refused.
 *
 * Placeholders are LQIP, not blurhash. See
 * docs/adr/0002-use-lqip-for-image-placeholders.md.
 *
 * @param options - Configuration for the image field
 * @param options.title - Display title (default: 'Image')
 * @param options.name - Field name/identifier (default: 'image')
 * @param options.group - Optional field group to assign the image to
 * @param options.description - Optional description for the image field
 * @param options.validation - Optional validation rule function for the image field
 * @param options.fields - Optional additional fields to include with the image
 * @param options.hotspot - Whether to include the hotspot field (default: false)
 * @param options.icon - Icon shown where the image is a rich-text block
 * @returns A Sanity field definition for an image type
 * @throws When `fields` holds an alt-text field (`alt`, `altText`,
 * `alternativeText`): alt text belongs to the asset in the media library.
 */
export default function defineImage(options: DefineImageOptions = {}) {
	const {
		title = 'Image',
		name = 'image',
		validation,
		description,
		fields,
		group,
		hotspot = false,
		icon,
	} = options;

	const altField = fields?.find((field) => ALT_FIELD_NAME.test(field.name));
	if (altField) {
		throw new Error(
			`defineImage('${name}'): remove the "${altField.name}" field. Alt text comes from the asset's altText in the media library.`,
		);
	}

	return defineField({
		name,
		type: 'image',
		title,
		icon,
		group,
		description,
		validation,
		options: {
			accept: 'image/webp, image/png, image/jpeg, image/avif',
			metadata: ['lqip'],
			hotspot,
		},
		fields,
	});
}
