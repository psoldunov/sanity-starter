import {
	getFileAsset,
	type SanityFileSource,
	type SanityImageSource,
} from '@sanity/asset-utils';
import { createImageUrlBuilder } from '@sanity/image-url';
import { dataset, projectId } from '@/sanity/env';
import { client as sanityClient } from '@/sanity/lib/client';
import type {
	SanityFileAssetReference,
	SanityImageAsset,
	SanityImageAssetReference,
	SanityImageCrop,
	SanityImageHotspot,
} from '@/sanity/types/sanity.types';

const builder = createImageUrlBuilder(sanityClient);

/** An image field as Sanity TypeGen describes it, with an optional `asset`. */
type ImageField = {
	/**
	 * Either an unresolved reference, or a full asset when the query
	 * dereferenced it with `asset->` — post cover images do the latter.
	 */
	asset?: SanityImageAssetReference | SanityImageAsset | null;
	crop?: SanityImageCrop | null;
	hotspot?: SanityImageHotspot | null;
	_type?: string;
};

/**
 * Union of project-level image shapes accepted by `urlFor`. Covers both the
 * strict library source type and the looser TypeGen shape.
 */
export type ImageInput = SanityImageSource | ImageField;

/**
 * Union of project-level file shapes accepted by `getSanityFileUrl`.
 * Covers both the strict library source type and the looser shape
 * produced by Sanity TypeGen.
 */
export type FileInput =
	| SanityFileSource
	| {
			asset?: SanityFileAssetReference | null;
			_type?: string;
	  };

/**
 * Gets the file asset information for a Sanity file source.
 *
 * @param sanityFile - The Sanity file source object to get the asset for
 * @returns The file asset object containing URL and metadata
 */
export function getSanityFileUrl(sanityFile: FileInput) {
	return getFileAsset(sanityFile as SanityFileSource, { projectId, dataset });
}

/**
 * Creates an image URL builder for Sanity images
 * @param source - The Sanity image source (asset reference, image object, or image URL)
 * @returns Image URL builder instance that can be chained with transformation methods
 */
export default function urlFor(source: ImageInput) {
	return builder.image(source as SanityImageSource);
}

/**
 * Generates a cached OG image URL using Next.js image optimization.
 * Routes the Sanity CDN URL through `/_next/image` so Next caches/optimizes it.
 *
 * An image field can hold an object with no asset, such as after a failed
 * upload. The URL builder throws on one, so it is skipped like an empty field.
 *
 * @param images - Image fields, in order of preference
 * @returns A `/_next/image` URL for the first image that has an asset, or
 * `undefined` when none has
 */
export function getCachedOGImageUrl(
	...images: (ImageField | null | undefined)[]
): string | undefined {
	const image = images.find((candidate) => candidate?.asset);
	if (!image) return undefined;

	const sanityImageUrl = urlFor(image)
		.width(1200)
		.height(630)
		.format('jpg')
		.quality(85)
		.url();

	const encodedImageUrl = encodeURIComponent(sanityImageUrl);
	return `/_next/image?url=${encodedImageUrl}&w=1200&q=85`;
}

/**
 * Reads the media-library alt text of the image a share card shows.
 *
 * @param images - Queried images, in the same preference order as their URLs.
 * @returns The selected image's description, or an empty string.
 */
export function getOGImageAlt(
	...images: Array<
		{ asset?: { altText?: string | null } | null } | null | undefined
	>
): string {
	return images.find((image) => image?.asset)?.asset?.altText ?? '';
}
