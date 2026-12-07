import { createFileRoute } from '@tanstack/react-router'
import {
  useCmsSection,
  useDestinations,
  usePublicBlogs,
  usePublicEvents,
  useUniversities,
} from '@/api/publicApi'
import { PageLoader } from '@/components/layout/PageLoader'
import { HomeHero } from './-components/HomeHero'
import {
  FeaturedUniversitiesSection,
  HowItWorksSection,
  LatestUpdatesSection,
  StudyDestinationsSection,
} from './-components/HomeSections'

export const Route = createFileRoute('/_public/')({
  component: HomePage,
})

function HomePage() {
  const heroQuery = useCmsSection('home_hero')
  const universitiesQuery = useUniversities()
  const destinationsQuery = useDestinations()
  const blogsQuery = usePublicBlogs()
  const eventsQuery = usePublicEvents()

  if (universitiesQuery.isLoading || destinationsQuery.isLoading) {
    return <PageLoader label="Loading FESHIA..." />
  }

  const heroContent = heroQuery.data?.content ?? {
    headline: 'Discover Global Universities. Navigate Admissions With Confidence.',
    subheadline:
      'Explore verified institutions across the UK, USA, Canada, Germany, China, and Russia — backed by AI research and dedicated Edufacts Consulting advisors.',
    primaryCta: 'Explore Universities',
    secondaryCta: 'Talk to a Consultant',
  }

  return (
    <>
      <HomeHero
        headline={heroContent.headline}
        subheadline={heroContent.subheadline}
        primaryCta={heroContent.primaryCta}
        secondaryCta={heroContent.secondaryCta}
      />
      <HowItWorksSection />
      <FeaturedUniversitiesSection
        universities={(universitiesQuery.data ?? []).filter((u) => u.isFeatured)}
      />
      <StudyDestinationsSection destinations={destinationsQuery.data ?? []} />
      <LatestUpdatesSection
        blogs={blogsQuery.data ?? []}
        events={eventsQuery.data ?? []}
      />
    </>
  )
}
