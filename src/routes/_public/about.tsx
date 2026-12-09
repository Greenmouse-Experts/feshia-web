import { createFileRoute } from '@tanstack/react-router'
import { Compass, Eye, HeartHandshake, Target } from 'lucide-react'
import { useCmsSection, usePublicCmsSections } from '@/api/publicApi'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const Route = createFileRoute('/_public/about')({
  component: AboutPage,
})

const ABOUT_SECTION_KEYS = ['our_story', 'what_we_do', 'our_mission', 'our_vision'] as const

const SECTION_CONFIG = [
  { key: 'our_story', legacyKey: 'ourStory', defaultTitle: 'Our Story', icon: Compass },
  { key: 'what_we_do', legacyKey: 'whatWeDo', defaultTitle: 'What We Do', icon: HeartHandshake },
  { key: 'our_mission', legacyKey: 'ourMission', defaultTitle: 'Our Mission', icon: Target },
  { key: 'our_vision', legacyKey: 'ourVision', defaultTitle: 'Our Vision', icon: Eye },
] as const

function AboutPage() {
  const sectionsQuery = usePublicCmsSections([...ABOUT_SECTION_KEYS])
  const sectionMap = new Map((sectionsQuery.data ?? []).map((s) => [s.sectionKey, s]))

  const hasAllFour = SECTION_CONFIG.every((cfg) => {
    const sec = sectionMap.get(cfg.key)
    return Boolean(sec?.content?.body?.trim() || sec?.content?.[cfg.legacyKey]?.trim())
  })

  const aboutUsQuery = useCmsSection('about_us', {
    enabled: !sectionsQuery.isLoading && !hasAllFour && !sectionMap.has('about_us'),
  })

  if (sectionsQuery.isLoading || (!hasAllFour && !sectionMap.has('about_us') && aboutUsQuery.isLoading)) {
    return <PageLoader label="Loading About Us..." />
  }

  const aboutUsFallback = sectionMap.get('about_us') ?? aboutUsQuery.data

  const blocks = SECTION_CONFIG.map((cfg) => {
    const sec = sectionMap.get(cfg.key)
    const title = sec?.content?.title?.trim() || sec?.title?.trim() || cfg.defaultTitle
    const body =
      sec?.content?.body?.trim() ||
      sec?.content?.[cfg.legacyKey]?.trim() ||
      aboutUsFallback?.content?.[cfg.legacyKey]?.trim() ||
      ''
    return {
      key: cfg.key,
      title,
      body,
      icon: cfg.icon,
    }
  })

  const hasAnyContent = blocks.some((b) => Boolean(b.body))
  const showError = !hasAnyContent && (sectionsQuery.isError || aboutUsQuery.isError)

  return (
    <>
      <PublicPageBanner
        eyebrow="Our Platform"
        title="About FESHIA"
        description="Unifying global university discovery, AI-assisted research, and dedicated human admission advisory."
        breadcrumbLabel="About Us"
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {showError ? (
          <ErrorState
            title="Unable to load About Us content"
            error={sectionsQuery.error ?? aboutUsQuery.error}
            onRetry={() => {
              sectionsQuery.refetch()
              if (!hasAllFour && !sectionMap.has('about_us')) {
                aboutUsQuery.refetch()
              }
            }}
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {blocks.map((b) => {
              const Icon = b.icon
              return (
                <Card key={b.key} className="transition-all hover:border-[#ED268F]/40">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-accent" />
                      {b.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {b.body || 'Details coming soon.'}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
