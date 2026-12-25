'use client';

import { Button, Flex, Label, Stack } from '@sanity/ui';
import { type StringInputProps, set } from 'sanity';

type ListOption = { title: string; value: string };

type PaddingStringInputProps = StringInputProps & {
	schemaType: StringInputProps['schemaType'] & {
		options?: {
			list?: ListOption[];
		};
	};
};

/**
 * Studio input showing a padding option list as a row of toggle buttons.
 *
 * @param props - Sanity's string input props; `options.list` supplies the buttons.
 * @returns The button row.
 */
export default function PaddingInput(props: PaddingStringInputProps) {
	const {
		value,
		onChange,
		schemaType: { options },
	} = props;

	const list = Array.isArray(options?.list)
		? (options.list as ListOption[])
		: [];

	return (
		<Stack gap={2}>
			<Flex gap={2} wrap='wrap'>
				{list.map((option) => (
					<Button
						key={option.value}
						mode={value === option.value ? 'default' : 'ghost'}
						tone={value === option.value ? 'primary' : 'default'}
						onClick={() => onChange(set(option.value))}
						padding={3}
					>
						<Stack>
							<Label align='center'>{option.title}</Label>
						</Stack>
					</Button>
				))}
			</Flex>
		</Stack>
	);
}
