import Container from '@/components/layout/Container';
import Section from '@/components/utility/Section';
import SmartImage from '@/components/utility/SmartImage';
import type { SectionProps } from '@/types';

/**
 * A hero: the heading, the copy and an image.
 *
 * The image is preloaded from `<head>` rather than discovered in the body, but
 * only as the page's first section: nothing stops an editor placing several
 * heroes, and preloading each one's image prioritises none of them. `sizes`
 * stops the browser fetching the widest srcset candidate on a phone.
 *
 * @param props - The `heroSection` fields, the section base fields and whether
 *   this is the first section.
 * @returns The hero section.
 */
export default function HeroSection(
	props: SectionProps<'heroSection'> & { isFirstSection?: boolean },
) {
	const { heading, paragraph, image, isFirstSection } = props;

	return (
		<Section {...props}>
			<Container>
				<div className='grid grid-cols-1 items-center gap-12 md:grid-cols-2'>
					<div>
						{!!heading && (
							<h1 className='text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl'>
								{heading}
							</h1>
						)}
						{!!paragraph && (
							<p className='mt-6 text-lg leading-relaxed whitespace-pre-line text-muted'>
								{paragraph}
							</p>
						)}
					</div>
					{!!image && (
						<SmartImage
							image={image}
							preload={isFirstSection}
							sizes='(min-width: 768px) 50vw, 100vw'
							className='h-auto w-full rounded-theme'
						/>
					)}
				</div>
			</Container>
		</Section>
	);
}
