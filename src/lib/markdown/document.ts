import { documentPath } from '@/lib/links';
import {
	blocks,
	frontMatter,
	heading,
	inline,
	prose,
	type Text,
} from '@/lib/markdown/format';
import { sectionImage } from '@/lib/markdown/image';
import { postBodyToMarkdown } from '@/lib/markdown/portableText';
import {
	type MarkdownContext,
	sectionToMarkdown,
} from '@/lib/markdown/sections';
import { stripSiteTitleSuffix } from '@/lib/metadataTitles';
import { firstText } from '@/lib/text';
import { toAbsoluteUrl } from '@/lib/url';
import type { PublishedPage, PublishedPost } from '@/types';

/**
 * The fields an index entry and a document's front matter read, which the
 * full documents and the index queries (`LLM_PAGES_QUERY`, `LLM_POSTS_QUERY`)
 * both carry.
 */
export type DocumentSummary = {
	title: Text;
	metaTitle: Text;
	metaDescription: Text;
	llmsSummary: Text;
	excerpt?: Text;
};

/** Everything a document's markdown needs besides the document. */
export type DocumentMarkdownContext = MarkdownContext & {
	/** The site name, which is cut from the end of a document's title. */
	siteName: string;
	/** The site description, which a document's own falls back to, as in `<head>`. */
	siteDescription?: string | null;
};

/**
 * A document's title as an index lists it: its meta title, else its title,
 * each without a trailing site name. A title that is only the site name stays
 * the site name.
 *
 * @param document - The page or post.
 * @param fallback - Used when the document has no title at all, e.g. the route.
 * @param siteName - The site name to cut from either title.
 * @returns The title.
 */
export function documentTitle(
	document: DocumentSummary,
	fallback: string,
	siteName: string,
): string {
	return inline(
		stripSiteTitleSuffix(document.metaTitle, siteName) ||
			stripSiteTitleSuffix(document.title, siteName) ||
			(document.metaTitle?.trim() || document.title?.trim()
				? siteName
				: fallback),
	);
}

/**
 * A document's description for agents: the editor's summary for AI agents,
 * then the same chain `generateMetadata` uses.
 *
 * @param document - The page or post.
 * @param siteDescription - The site-wide description.
 * @returns The description, or an empty string.
 */
export function documentDescription(
	document: DocumentSummary,
	siteDescription: string | null | undefined,
): string {
	return inline(
		firstText(
			document.llmsSummary,
			document.metaDescription,
			document.excerpt,
			siteDescription,
		),
	);
}

/**
 * A page as Markdown: YAML front matter, then every visible section in order.
 *
 * Built from the section data rather than the rendered HTML, so the copy reads
 * as copy and design-only markup never reaches the model.
 *
 * @param page - The page, as `PAGE_QUERY` returns it, read without stega.
 * @param context - The site URL, name and description.
 * @returns The document, ending in a newline.
 */
export function pageToMarkdown(
	page: PublishedPage,
	context: DocumentMarkdownContext,
): string {
	const route = page.route ?? '/';
	const summary = { ...page, llmsSummary: page.geo?.llmsSummary };

	const fields = {
		title: documentTitle(summary, route, context.siteName),
		description: documentDescription(summary, context.siteDescription),
		url: toAbsoluteUrl(context.siteUrl, route),
		updated: page._updatedAt.slice(0, 10),
	};

	const body = blocks(
		(page.sections ?? [])
			.filter((section) => !section.hidden)
			.map((section) => sectionToMarkdown(section, context)),
	);

	return `${frontMatter(fields)}\n\n${body}\n`;
}

/**
 * A post as Markdown: front matter, then the article as its template shows
 * it — title, excerpt, cover image, body.
 *
 * @param post - The post, as `POST_QUERY` returns it, read without stega.
 * @param context - The site URL, name and description.
 * @returns The document, ending in a newline.
 */
export function postToMarkdown(
	post: PublishedPost,
	context: DocumentMarkdownContext,
): string {
	const path = documentPath('post', post.slug ?? undefined);
	const summary = { ...post, llmsSummary: post.geo?.llmsSummary };

	const fields = {
		title: documentTitle(summary, path, context.siteName),
		description: documentDescription(summary, context.siteDescription),
		url: `${context.siteUrl}${path}`,
		published: post.publishedAt?.slice(0, 10) ?? '',
		updated: post._updatedAt.slice(0, 10),
	};

	const body = blocks(
		heading(1, post.title),
		prose(post.excerpt),
		sectionImage(post.coverImage),
		postBodyToMarkdown(post.content, fields.url),
	);

	return `${frontMatter(fields)}\n\n${body}\n`;
}
