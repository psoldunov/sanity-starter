import Container from '@/components/layout/Container';
import Section from '@/components/utility/Section';
import SmartImage from '@/components/utility/SmartImage';
import type { SectionProps } from '@/types';

/**
 * An image beside a heading and copy.
 *
 * @param props - The `imageTextSection` fields plus the section base fields.
 * @returns The image and text section.
 */
export default function ImageTextSection(
	props: SectionProps<'imageTextSection'>,
) {
	const { heading, paragraph, image } = props;

	return (
		<Section {...props}>
			<Container>
				<div className='grid grid-cols-1 items-center gap-12 md:grid-cols-2'>
					<SmartImage
						image={image}
						sizes='(min-width: 768px) 50vw, 100vw'
						className='h-auto w-full rounded-theme'
					/>
					<div>
						{!!heading && (
							<h2 className='text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl'>
								{heading}
							</h2>
						)}
						{!!paragraph && (
							<p className='mt-6 text-lg leading-relaxed whitespace-pre-line text-muted'>
								{paragraph}
							</p>
						)}
					</div>
				</div>
			</Container>
		</Section>
	);
}
