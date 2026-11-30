import clsx, { type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * `twMerge`, taught the custom theme tokens defined in
 * `src/styles/globals.css`.
 *
 * tailwind-merge only knows Tailwind's built-in scales. A token added to a
 * theme namespace it does not know about produces a class it cannot place in a
 * conflict group, so the override silently fails and BOTH classes survive:
 * without its entry, `cn('rounded-lg', 'rounded-theme')` returns both, and
 * which one wins is down to CSS source order.
 *
 * Colours are the exception — an unrecognised `bg-*` / `text-*` value falls
 * back to the colour group on its own, so `--color-*` tokens need no entry.
 * `override` instead of `extend` could take that fallback away. A `--text-*`
 * size with no entry would break first: twMerge would have to guess between
 * font-size and colour.
 *
 * **Every non-colour token added to `@theme` needs a line here, in the same
 * commit.** The tailwind-merge key matches the CSS namespace: `--radius-*` →
 * `radius`, `--text-*` → `text`, `--leading-*` → `leading`, `--spacing-*` →
 * `spacing`, `--shadow-*` → `shadow`, `--ease-*` → `ease`, `--animate-*` →
 * `animate`, and so on.
 */
const twMerge = extendTailwindMerge({
	extend: {
		theme: {
			ease: ['accordion'],
			radius: ['theme'],
		},
	},
});

/**
 * Combines class names using clsx and tailwind-merge
 * @param inputs - Class values to combine
 * @returns Merged class names string
 */
export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}
