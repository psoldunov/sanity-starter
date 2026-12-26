import { SubscriptIcon, SuperscriptIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * The inline styles of every rich text field: Sanity's five defaults, which
 * naming any decorator would otherwise replace, plus superscript and subscript.
 * Sanity has no icon or editor rendering for those two, so both are supplied
 * here.
 *
 * @remarks `data-sanity-icon` and the padded `viewBox` size a Lucide glyph like
 * the native toolbar icons beside it.
 */
export const DECORATORS = [
	{ title: 'Strong', value: 'strong' },
	{ title: 'Italic', value: 'em' },
	{ title: 'Code', value: 'code' },
	{ title: 'Underline', value: 'underline' },
	{ title: 'Strike', value: 'strike-through' },
	{
		title: 'Superscript',
		value: 'sup',
		icon: () => <SuperscriptIcon data-sanity-icon viewBox='-3 -3 30 30' />,
		component: ({ children }: { children?: ReactNode }) => (
			<sup>{children}</sup>
		),
	},
	{
		title: 'Subscript',
		value: 'sub',
		icon: () => <SubscriptIcon data-sanity-icon viewBox='-3 -3 30 30' />,
		component: ({ children }: { children?: ReactNode }) => (
			<sub>{children}</sub>
		),
	},
];
