import { getImage, type SanityImageSource } from '@sanity/asset-utils';
import Image from 'next/image';
import {
	isDereferencedAsset,
	isPassThroughUrl,
	optimizerSourceUrl,
	resolveAltText,
	resolveImageDimensions,
	resolveImagePlaceholder,
	resolveImageSizes,
} from '@/lib/image';
import { dataset, projectId } from '@/sanity/env';
import urlFor from '@/sanity/lib/utils';
import type { SmartImageProps } from '@/types';

/**
 * Reports a content image that ended up with no alt text from any source.
 *
 * Development only: an empty alt is correct for a decorative image and a
 * content bug everywhere else, and a build should not fail on CMS content.
 *
 * @param alt - The alt text that was resolved.
 * @param decorative - Whether the image is marked presentational.
 * @param url - Image URL, so the message names the offending asset.
 */
function warnOnMissingAlt(
	alt: string,
	decorative: boolean | undefined,
	url: string,
): void {
	if (decorative || alt || process.env.NODE_ENV === 'production') {
		return;
	}

	console.error(
		`SmartImage: no alt text for ${url}. Set altText in the media library, pass alt, or pass decorative if the image is purely presentational.`,
	);
}

/**
 * The fetch priority for an image. Next's `preload` adds the preload link but
 * leaves the `<img>` at the browser's default priority, so the LCP image asks
 * for `high` itself.
 *
 * @param preload - Whether the image is the page's preloaded LCP image.
 * @returns `'high'` for a preloaded image, otherwise `undefined`.
 */
function fetchPriorityFor(preload: boolean | undefined) {
	return preload ? ('high' as const) : undefined;
}

/**
 * Renders a Sanity image with `next/image`, supporting both dereferenced and
 * referenced assets. Dereferenced assets carry Sanity's LQIP — a base64 data
 * URI usable as-is — which becomes the blur placeholder.
 *
 * Raster images go through Next's image optimiser (`/_next/image`), which
 * resizes one high-quality Sanity source per srcset width and caches the
 * result: the Sanity CDN serves each variant once, not once per visitor.
 *
 * The resolution rules — alt text, dimensions, `sizes`, whether an image is
 * passed through untouched — live in `src/lib/image.ts` so they are
 * unit-testable without rendering, and so this component stays a thin mapping
 * onto `next/image`.
 *
 * Crop and hotspot can only be applied by the URL builder; without either, the
 * asset's own URL is already correct and cheaper. The crop only reaches the
 * served file through `urlFor`'s `rect`, which Sanity applies to raster images
 * alone, so a pass-through image ignores it.
 *
 * The cast to `SanityImageSource` is safe: `SmartImageObject` is its queried
 * subset, and the asset guard supplies the field the URL helpers require.
 *
 * @param props - Sanity image object plus `next/image` options.
 * @returns A `next/image` element, or `null` when there is no image or no
 *   asset yet.
 */
export default function SmartImage({
	image,
	width,
	height,
	fill,
	alt,
	decorative,
	sizes,
	quality,
	preload,
	...rest
}: SmartImageProps) {
	if (!image?.asset) {
		return null;
	}

	const { asset } = image;
	const isDereferenced = isDereferencedAsset(asset);
	const source = image as unknown as SanityImageSource;
	const imageAsset = isDereferenced
		? asset
		: getImage(source, { projectId, dataset }).asset;

	const hasCropOrHotspot = Boolean(image.crop || image.hotspot);
	const resolvedUrl = hasCropOrHotspot ? urlFor(source).url() : imageAsset.url;

	if (!resolvedUrl) {
		return null;
	}

	const placeholder = resolveImagePlaceholder(
		resolvedUrl,
		isDereferenced ? imageAsset.metadata?.lqip : undefined,
	);
	const resolvedAlt = resolveAltText({
		alt,
		altText: isDereferenced ? asset.altText : undefined,
		caption: image.caption,
		decorative,
	});

	warnOnMissingAlt(resolvedAlt, decorative, resolvedUrl);

	const unoptimized = isPassThroughUrl(resolvedUrl);

	const dimensions = resolveImageDimensions({
		width,
		height,
		fill,
		dimensions: imageAsset.metadata?.dimensions,
		crop: unoptimized ? undefined : image.crop,
	});

	return (
		<Image
			src={
				unoptimized
					? resolvedUrl
					: optimizerSourceUrl(resolvedUrl, { width, height, fill })
			}
			unoptimized={unoptimized}
			alt={resolvedAlt}
			width={dimensions.width}
			height={dimensions.height}
			placeholder={placeholder ? 'blur' : undefined}
			blurDataURL={placeholder}
			fill={fill}
			sizes={resolveImageSizes(sizes, fill)}
			quality={quality}
			preload={preload}
			fetchPriority={fetchPriorityFor(preload)}
			{...rest}
		/>
	);
}
