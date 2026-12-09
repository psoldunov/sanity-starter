import type { MetadataRoute } from 'next';
import { getPublishedSettings } from '@/sanity/lib/fetchers';

/**
 * Serves the site's name and favicon as a web manifest.
 *
 * @returns The manifest.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
	const settings = await getPublishedSettings();
	return {
		name: settings?.siteName || 'Site',
		start_url: '/',
		icons: [{ src: '/favicon.ico', sizes: 'any', type: 'image/x-icon' }],
	};
}
