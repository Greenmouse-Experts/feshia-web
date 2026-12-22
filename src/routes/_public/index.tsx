import { createFileRoute } from '@tanstack/react-router'
import { HomeHero } from './-components/HomeHero'
import {
  FeaturedUniversitiesSection,
  HowItWorksSection,
  IndustryPartnershipsSection,
  LatestUpdatesSection,
  StudyDestinationsSection,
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
      <StudyDestinationsSection />
      <LatestUpdatesSection />
      <IndustryPartnershipsSection />
    </>
  )
}
