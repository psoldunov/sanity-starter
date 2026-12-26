/** @file Sizes the Lucide icons of the schema like Sanity's own. */

import { LucideProvider } from 'lucide-react';
import type { LayoutProps } from 'sanity';

/**
 * The Studio with its Lucide icons drawn at `1em`, so Sanity's own icon rules
 * size them wherever they appear. The stroke is the 1.2px of `@sanity/icons`.
 *
 * @param props - The Studio's layout props.
 * @returns The default layout.
 */
export default function StudioLayout(props: LayoutProps) {
	return (
		<LucideProvider size='1em' strokeWidth={1.2} nonScalingStroke>
			{props.renderDefault(props)}
		</LucideProvider>
	);
}
