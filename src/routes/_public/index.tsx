import { createFileRoute } from '@tanstack/react-router'
import {
  useCmsSection,
  useDestinations,
  usePublicBlogs,
  usePublicEvents,
  useUniversities,
} from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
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
      'Explore verified institutions across the UK, USA, Canada, Germany, China, and Russia — backed by AI research and dedicated FESHIA advisors.',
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
      {heroQuery.isError && (
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <ErrorState
            title="Unable to load live hero banner content"
            error={heroQuery.error}
            onRetry={() => heroQuery.refetch()}
          />
        </div>
      )}
      <HowItWorksSection />
      <FeaturedUniversitiesSection
        universities={(universitiesQuery.data ?? []).filter((u) => u.isFeatured)}
        isError={universitiesQuery.isError}
        error={universitiesQuery.error}
        onRetry={() => universitiesQuery.refetch()}
      />
      <StudyDestinationsSection
        destinations={destinationsQuery.data ?? []}
        isError={destinationsQuery.isError}
        error={destinationsQuery.error}
        onRetry={() => destinationsQuery.refetch()}
      />
      <LatestUpdatesSection
        blogs={blogsQuery.data ?? []}
        blogsError={blogsQuery.isError ? blogsQuery.error : null}
        onRetryBlogs={() => blogsQuery.refetch()}
        events={eventsQuery.data ?? []}
        eventsError={eventsQuery.isError ? eventsQuery.error : null}
        onRetryEvents={() => eventsQuery.refetch()}
      />
    </>
  )
}
