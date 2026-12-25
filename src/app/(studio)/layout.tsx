import type { Metadata } from 'next';

export const metadata: Metadata = {
	title: 'Sanity Dashboard',
};

/**
 * Root layout of the Studio, which shares nothing with the site's.
 *
 * @param props.children - The Studio page.
 * @returns The document shell.
 */
export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang='en'>
			<body style={{ margin: '0' }}>{children}</body>
		</html>
	);
}
