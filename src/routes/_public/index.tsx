import { createFileRoute } from '@tanstack/react-router'
import { HomeHero } from './-components/HomeHero'
import {
  FeaturedUniversitiesSection,
  HowItWorksSection,
  IndustryPartnershipsSection,
  LatestUpdatesSection,
  StudyDestinationsSection,
  TrendingStudyAreasSection,
} from './-components/HomeSections'

export const Route = createFileRoute('/_public/')({
  component: HomePage,
})

function HomePage() {
  return (
    <>
      <HomeHero />
      <HowItWorksSection />
      <FeaturedUniversitiesSection />
      <TrendingStudyAreasSection />
      <StudyDestinationsSection />
      <LatestUpdatesSection />
      <IndustryPartnershipsSection />
    </>
  )
}
