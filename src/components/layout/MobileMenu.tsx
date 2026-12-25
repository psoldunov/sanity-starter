'use client';

import type { ComponentProps, MouseEvent } from 'react';

/**
 * Closes the menu when the click landed on one of its links.
 *
 * @param event - A click anywhere inside the `<details>`.
 */
function closeOnLinkClick(event: MouseEvent<HTMLDetailsElement>) {
	if (event.target instanceof Element && event.target.closest('a')) {
		event.currentTarget.open = false;
	}
}

/**
 * A `<details>` disclosure that closes when one of its links is followed.
 *
 * Client leaf: client navigation keeps the header mounted, so an open menu
 * would stay open over the new page. Listening for the click rather than the
 * pathname also covers a link to the current page. Enter on a link fires the
 * same click, and without JavaScript the browser still opens and closes it.
 *
 * @param props - Everything `<details>` accepts.
 * @returns The disclosure element.
 */
export default function MobileMenu(props: ComponentProps<'details'>) {
	// biome-ignore lint/a11y/useKeyWithClickEvents: Enter on a link fires a click
	return <details {...props} onClick={closeOnLinkClick} />;
}
