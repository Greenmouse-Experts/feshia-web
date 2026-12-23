import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { HomeHero, type SearchHeroMode } from './-components/HomeHero'
import type { CourseSearchQuery } from './-components/CourseSearchBar'
import { HowItWorksSection } from './-components/HowItWorksSection'
import { IndustryPartnershipsSection } from './-components/IndustryPartnershipsSection'
import {
  FeaturedUniversitiesSection,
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
  const [mode, setMode] = useState<SearchHeroMode>('courses')
  const [keyword, setKeyword] = useState('')

  const handleModeChange = (nextMode: SearchHeroMode) => {
    setMode(nextMode)
    setKeyword('')
  }

  const handleCourseSearch = (query: CourseSearchQuery) => {
    void navigate({
      to: '/universities',
      search: {
        mode: 'courses',
        subject: query.subject || undefined,
        country: query.country || undefined,
        level: query.level || undefined,
        page: 1,
      },
    })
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
      <HomeHero
        mode={mode}
        keyword={keyword}
        onModeChange={handleModeChange}
        onSubmitKeyword={handleSubmitKeyword}
        onCourseSearch={handleCourseSearch}
        onClearKeyword={() => setKeyword('')}
        showPrimaryCta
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
