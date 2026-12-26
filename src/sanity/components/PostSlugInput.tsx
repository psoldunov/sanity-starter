import { Box, Flex, Text } from '@sanity/ui';
import type { SlugInputProps } from 'sanity';
import { documentPath } from '@/lib/links';

/**
 * Slug input with the route posts live under shown in front of it, so an editor
 * sees the full path (`/posts/` + slug) rather than a bare segment.
 *
 * @param props - The default slug input props.
 * @returns The route prefix beside Sanity's own slug input.
 */
export default function PostSlugInput(props: SlugInputProps) {
	return (
		<Flex align='center' gap={1}>
			<Box paddingY={3}>
				<Text muted>{`${documentPath('post')}/`}</Text>
			</Box>
			<Box flex={1}>{props.renderDefault(props)}</Box>
		</Flex>
	);
}
