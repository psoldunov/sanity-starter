'use server';

import { draftMode } from 'next/headers';

/**
 * Disables draft mode.
 * @returns A promise that resolves when draft mode is disabled.
 */
export async function disableDraftMode() {
	(await draftMode()).disable();
}
