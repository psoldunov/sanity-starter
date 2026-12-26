import { DEFAULT_SITE_NAME } from '@/config';
import { pageToMarkdown, postToMarkdown } from '@/lib/markdown/document';
import {
	blogIndexMarkdown,
	isListed,
	llmsFullTxt,
} from '@/lib/markdown/indexFiles';
import { llmResponse } from '@/lib/markdown/response';
import { getSiteUrl } from '@/lib/url';
import {
	getIndexablePages,
	getIndexablePosts,
	getPublishedBlogPage,
	getPublishedPage,
	getPublishedPost,
	getPublishedSettings,
} from '@/sanity/lib/fetchers';

/**
 * @file `/llms-full.txt`: every listed page's and post's markdown in one file —
 * the blog index, then pages in route order, then posts newest first — for an agent that wants the
 * whole site in one read. Optional documents are included; unlisted ones are
 * not.
 */
export const dynamic = 'force-static';

/**
 * Builds `/llms-full.txt`.
 *
 * Each full document is the same cached request its own `.md` route makes.
 *
 * @returns The file, as `text/plain`.
 */
export async function GET() {
	const [pages, posts, blog, settings] = await Promise.all([
		getIndexablePages(),
		getIndexablePosts(),
		getPublishedBlogPage(),
		getPublishedSettings(),
	]);

	const [fullPages, fullPosts] = await Promise.all([
		Promise.all(
			pages.flatMap(({ route, llmsListing }) =>
				route && isListed(llmsListing) ? [getPublishedPage(route)] : [],
			),
		),
		Promise.all(
			posts.flatMap(({ slug, llmsListing }) =>
				slug && isListed(llmsListing) ? [getPublishedPost(slug)] : [],
			),
		),
	]);

	const context = {
		siteUrl: getSiteUrl(),
		siteName: settings?.siteName || DEFAULT_SITE_NAME,
		siteDescription: settings?.siteDescription,
	};
	const listedPosts = posts.filter(({ llmsListing }) => isListed(llmsListing));
	const documents = [
		...(listedPosts.length
			? [blogIndexMarkdown(blog, listedPosts, context.siteUrl)]
			: []),
		...fullPages.flatMap((page) =>
			page ? [pageToMarkdown(page, context)] : [],
		),
		...fullPosts.flatMap((post) =>
			post?.slug ? [postToMarkdown(post, context)] : [],
		),
	];

	return llmResponse(llmsFullTxt(documents), { format: 'text' });
}
