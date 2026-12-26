import { Box, Flex, Text } from '@sanity/ui';
import type { SlugInputProps } from 'sanity';

interface PrefixedSlugInputProps extends SlugInputProps {
	prefix: string;
}

/**
 * Slug input with the route it lives under shown in front of it, so an editor
 * sees the full path (`/posts/` + slug) rather than a bare segment.
 *
 * @param props - The default slug input props plus the `prefix` to show.
 * @returns The prefix beside Sanity's own slug input.
 */
export default function PrefixedSlugInput({
	prefix,
	...props
}: PrefixedSlugInputProps) {
	return (
		<Flex align='center' gap={1}>
			<Box paddingY={3}>
				<Text muted>{prefix}</Text>
			</Box>
			<Box flex={1}>{props.renderDefault(props)}</Box>
		</Flex>
	);
}
