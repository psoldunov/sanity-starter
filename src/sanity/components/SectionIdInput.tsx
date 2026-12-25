'use client';

import { Card, Select, Stack, Text } from '@sanity/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	type StringInputProps,
	set,
	unset,
	useDocumentStore,
	useFormValue,
} from 'sanity';
import { FormField } from 'sanity/_dangerously_use_private_internals_that_do_not_follow_semver/lazy';
import { apiVersion } from '@/sanity/env';

type SectionIdCandidate = {
	id?: unknown;
};

function extractSectionIds(sections: SectionIdCandidate[]): string[] {
	return sections
		.filter((section): section is { id: string } => {
			return (
				typeof section === 'object' &&
				section !== null &&
				'id' in section &&
				typeof section.id === 'string' &&
				section.id.trim() !== ''
			);
		})
		.map((section) => section.id);
}

/**
 * Picks the section of the linked page that a link points at. Section anchors
 * only apply to pages, so the field is hidden for any other linkable type (e.g.
 * `post`). `isPage` starts as `true` to avoid a flash for the common page case;
 * a non-page reference instead shows the control briefly until its `_type`
 * resolves.
 *
 * `listenQuery` with the `drafts` perspective mirrors the editor's live state,
 * so section IDs added but not yet published still appear. The query resolves
 * the draft id when one exists, else the published id.
 *
 * `valueRef` lets the callbacks read the latest value without depending on it;
 * otherwise the live query listener would be torn down and rebuilt on every
 * selection. It is written in an effect rather than during render: React 19 may
 * render concurrently and discard the result, and a ref write from a discarded
 * render would still be observable.
 *
 * Picking another page clears the anchor. A query result does not: it arrives
 * whenever anyone edits the target page, so clearing would write into this
 * document just for viewing it mid-edit. A missing anchor is flagged instead,
 * and stays selectable so the select shows what is stored.
 *
 * A failed query says nothing about the target page, so the stored anchor stays
 * selectable and is not flagged as missing.
 *
 * @param props - Standard Sanity string input props for `sectionId`.
 * @returns The anchor picker, or `null` when the link has no page to anchor to.
 */
export default function SectionIdInput(props: StringInputProps) {
	const { id, value, onChange, path } = props;
	const parentPath = path.slice(0, -1);
	const parent = useFormValue(parentPath) as
		| { page?: { reference?: { _ref?: string } } }
		| undefined;
	const pageRef = parent?.page?.reference;
	const currentPageRef = pageRef?._ref;
	const documentStore = useDocumentStore();
	const [sectionIds, setSectionIds] = useState<string[]>([]);
	const [loading, setLoading] = useState(false);
	const [failed, setFailed] = useState(false);
	const [isPage, setIsPage] = useState(true);
	const previousPageRef = useRef<string | undefined>(undefined);

	const valueRef = useRef(value);
	useEffect(() => {
		valueRef.current = value;
	}, [value]);

	const clearSectionId = useCallback(() => {
		if (valueRef.current) {
			onChange(unset());
		}
	}, [onChange]);

	useEffect(() => {
		const pageChanged =
			previousPageRef.current !== undefined &&
			previousPageRef.current !== currentPageRef;

		if (pageChanged) {
			clearSectionId();
		}

		if (!currentPageRef) {
			setSectionIds([]);
			previousPageRef.current = undefined;
			return;
		}

		previousPageRef.current = currentPageRef;
		setIsPage(true);
		setLoading(true);
		setFailed(false);

		const subscription = documentStore
			.listenQuery(
				`*[_id in [$pageId, "drafts." + $pageId]][0]{
						_type,
						sections[]{ id }
					}`,
				{ pageId: currentPageRef },
				{ perspective: 'drafts', apiVersion },
			)
			.subscribe({
				next: (
					doc: { _type?: string; sections?: SectionIdCandidate[] } | null,
				) => {
					const referencedIsPage = doc?._type === 'page';
					setIsPage(referencedIsPage);

					const ids =
						referencedIsPage && Array.isArray(doc?.sections)
							? extractSectionIds(doc.sections)
							: [];
					setSectionIds(ids);
					setLoading(false);
				},
				error: (error: unknown) => {
					console.error('Error fetching section IDs:', error);
					setSectionIds([]);
					setFailed(true);
					setLoading(false);
				},
			});

		return () => {
			subscription.unsubscribe();
		};
	}, [currentPageRef, clearSectionId, documentStore]);

	const isUnlisted = !loading && !!value && !sectionIds.includes(value);
	const isMissing = isUnlisted && !failed;

	const options = useMemo(
		() => [
			{ value: '', title: 'No anchor' },
			...sectionIds.map((id) => ({ value: id, title: id })),
			...(isUnlisted && value
				? [{ value, title: isMissing ? `${value} (missing)` : value }]
				: []),
		],
		[sectionIds, isUnlisted, isMissing, value],
	);

	if (!pageRef?._ref || !isPage) {
		return null;
	}

	return (
		<FormField
			title='Section ID'
			description='Anchor to a section on the linked page'
			inputId={id}
			path={path}
		>
			<Stack gap={2}>
				<Select
					id={id}
					value={value || ''}
					onChange={(event) => {
						const nextValue = event.currentTarget.value;
						onChange(nextValue ? set(nextValue) : unset());
					}}
					aria-busy={loading}
				>
					{options.map((option) => (
						<option key={option.value} value={option.value}>
							{option.title}
						</option>
					))}
				</Select>
				{loading && (
					<Text size={1} muted>
						Loading section IDs...
					</Text>
				)}
				{isMissing && (
					<Card tone='caution' padding={3} radius={2} border>
						<Text size={1}>
							Section “{value}” no longer exists on the linked page. Pick
							another anchor or choose “No anchor”.
						</Text>
					</Card>
				)}
				{failed && (
					<Card tone='caution' padding={3} radius={2} border>
						<Text size={1}>
							The sections of the linked page could not be loaded. Reload the
							Studio to try again.
						</Text>
					</Card>
				)}
				{!loading && !failed && sectionIds.length === 0 && (
					<Text size={1} muted>
						No section IDs found for this page.
					</Text>
				)}
			</Stack>
		</FormField>
	);
}
