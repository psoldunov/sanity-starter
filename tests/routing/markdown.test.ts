import { describe, expect, test } from 'bun:test';
import { indexGroups } from '@/lib/markdown/indexFiles';
import {
	htmlPathToMarkdownPath,
	markdownPathToHtmlPath,
} from '@/lib/markdown/paths';

describe('markdown paths', () => {
	test('maps a page or post to its markdown path and back', () => {
		for (const [html, markdown] of [
			['/', '/index.md'],
			['/about', '/about.md'],
			['/company/team', '/company/team.md'],
			['/posts/hello-world', '/posts/hello-world.md'],
		]) {
			expect(htmlPathToMarkdownPath(html)).toBe(markdown);
			expect(markdownPathToHtmlPath(markdown)).toBe(html);
		}
	});

	test('rejects paths that name no markdown', () => {
		expect(markdownPathToHtmlPath('/about')).toBeUndefined();
		expect(markdownPathToHtmlPath('/about.mdx')).toBeUndefined();
		expect(markdownPathToHtmlPath('/.md')).toBeUndefined();
		expect(markdownPathToHtmlPath('/a/.md')).toBeUndefined();
		expect(markdownPathToHtmlPath('about.md')).toBeUndefined();
	});
});

describe('llms.txt listing', () => {
	const summary = { title: 'T', metaTitle: null, metaDescription: null };
	const blog = { ...summary, title: 'Blog', description: null };

	test('groups documents by their listing, defaulting to listed', () => {
		const groups = indexGroups(
			[
				{ ...summary, route: '/', llmsSummary: null, llmsListing: null },
				{
					...summary,
					route: '/faq',
					llmsSummary: null,
					llmsListing: 'optional',
				},
				{
					...summary,
					route: '/old',
					llmsSummary: null,
					llmsListing: 'unlisted',
				},
			],
			[
				{
					...summary,
					slug: 'hi',
					llmsSummary: 'Says hi.',
					llmsListing: 'listed',
				},
			],
			{ blog, siteUrl: 'https://example.com', siteName: 'Acme' },
		);
		const urls = Object.fromEntries(
			groups.map((group) => [group.title, group.entries.map((e) => e.url)]),
		);

		expect(urls).toEqual({
			Pages: ['https://example.com/index.md', 'https://example.com/posts.md'],
			Posts: ['https://example.com/posts/hi.md'],
			Optional: ['https://example.com/faq.md'],
		});
		expect(groups[1]?.entries[0]?.description).toBe('Says hi.');
	});

	test('names a document titled only by the site name, never by its path', () => {
		const groups = indexGroups(
			[
				{
					...summary,
					title: 'Acme',
					metaTitle: 'Acme | Acme',
					route: '/',
					llmsSummary: null,
					llmsListing: null,
				},
				{
					...summary,
					title: null,
					route: '/untitled',
					llmsSummary: null,
					llmsListing: null,
				},
			],
			[],
			{ blog, siteUrl: 'https://example.com', siteName: 'Acme' },
		);

		expect(groups[0]?.entries.map((e) => e.title).slice(0, 2)).toEqual([
			'Acme',
			'/untitled',
		]);
	});
});
