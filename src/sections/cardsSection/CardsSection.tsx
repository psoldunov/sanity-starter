import Container from '@/components/layout/Container';
import Section from '@/components/utility/Section';
import SmartImage from '@/components/utility/SmartImage';
import type { SectionProps } from '@/types';

/**
 * A grid of cards.
 *
 * A card image sets both `width` and `height`: the CDN crops to a square, so
 * the file matches the box `object-cover` fills, at 1x or 2x.
 *
 * @param props - The `cardsSection` fields plus the section base fields.
 * @returns The cards section.
 */
export default function CardsSection(props: SectionProps<'cardsSection'>) {
	const { heading, cards } = props;

	return (
		<Section {...props}>
			<Container>
				{!!heading && (
					<h2 className='mb-12 text-center text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl'>
						{heading}
					</h2>
				)}
				<div className='grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3'>
					{cards?.map((card) => (
						<div
							key={card._key}
							className='flex flex-col rounded-theme border border-border bg-surface p-6'
						>
							{!!card.image && (
								<SmartImage
									image={card.image}
									width={64}
									height={64}
									sizes='64px'
									className='mb-4 h-16 w-16 rounded-theme object-cover'
								/>
							)}
							{!!card.heading && (
								<h3 className='mb-2 text-lg font-semibold text-foreground'>
									{card.heading}
								</h3>
							)}
							{!!card.paragraph && (
								<p className='text-sm/6 text-muted'>{card.paragraph}</p>
							)}
						</div>
					))}
				</div>
			</Container>
		</Section>
	);
}
