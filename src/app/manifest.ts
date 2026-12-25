import type { MetadataRoute } from 'next';
import { DEFAULT_SITE_NAME } from '@/config';
import { getPublishedSettings } from '@/sanity/lib/fetchers';

/**
 * Serves the site's name and favicon as a web manifest.
 *
 * @returns The manifest.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
	const settings = await getPublishedSettings();
	return {
		name: settings?.siteName || DEFAULT_SITE_NAME,
		start_url: '/',
		icons: [{ src: '/favicon.ico', sizes: 'any', type: 'image/x-icon' }],
	};
}
