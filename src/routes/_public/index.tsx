import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  UniversitySearchHero,
  type UniversitySearchMode,
} from './universities/-components/UniversitySearchHero'
import {
  FeaturedUniversitiesSection,
  HowItWorksSection,
  IndustryPartnershipsSection,
  LatestUpdatesSection,
  PlatformStatsSection,
  StudyDestinationsSection,
  TrendingStudyAreasSection,
} from './-components/HomeSections'

export const Route = createFileRoute('/_public/')({
  component: HomePage,
})

function HomePage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<UniversitySearchMode>('universities')
  const [keyword, setKeyword] = useState('')

  const handleModeChange = (nextMode: UniversitySearchMode) => {
    setMode(nextMode)
    setKeyword('')
  }

  const handleSubmitKeyword = (rawValue: string) => {
    const trimmed = rawValue.trim()
    setKeyword(trimmed)
    if (mode === 'courses' || mode === 'careers') {
      void navigate({
        to: '/universities',
        search: {
          mode,
          subject: trimmed || undefined,
          page: 1,
        },
      })
      return
    }
    void navigate({
      to: '/universities',
      search: {
        mode,
        search: trimmed || undefined,
        page: 1,
      },
    })
  }

  return (
    <>
      <UniversitySearchHero
        mode={mode}
        keyword={keyword}
        onModeChange={handleModeChange}
        onSubmitKeyword={handleSubmitKeyword}
        onClearKeyword={() => setKeyword('')}
      />
      <PlatformStatsSection />
      <HowItWorksSection />
      <FeaturedUniversitiesSection />
      <TrendingStudyAreasSection />
      <StudyDestinationsSection />
      <LatestUpdatesSection />
      <IndustryPartnershipsSection />
    </>
  )
}
