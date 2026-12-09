import { createFileRoute } from '@tanstack/react-router'
import { Compass, Eye, HeartHandshake, Target } from 'lucide-react'
import { useCmsSection } from '@/api/publicApi'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const Route = createFileRoute('/_public/about')({
  component: AboutPage,
})

function AboutPage() {
  const { data: section, isLoading, isError, error, refetch } = useCmsSection('about_us')

  if (isLoading) return <PageLoader label="Loading About Us..." />

  const content = section?.content ?? {
    ourStory: '',
    whatWeDo: '',
    ourMission: '',
    ourVision: '',
  }

  const blocks = [
    { title: 'Our Story', body: content.ourStory, icon: Compass },
    { title: 'What We Do', body: content.whatWeDo, icon: HeartHandshake },
    { title: 'Our Mission', body: content.ourMission, icon: Target },
    { title: 'Our Vision', body: content.ourVision, icon: Eye },
  ]

  return (
    <>
      <PublicPageBanner
        eyebrow="Our Platform"
        title="About FESHIA"
        description="Unifying global university discovery, AI-assisted research, and dedicated human admission advisory."
        breadcrumbLabel="About Us"
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {isError || !section ? (
          <ErrorState
            title="Unable to load About Us content"
            error={error}
            onRetry={() => refetch()}
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {blocks.map((b) => {
              const Icon = b.icon
              return (
                <Card key={b.title} className="transition-all hover:border-[#ED268F]/40">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-accent" />
                      {b.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">{b.body}</p>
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
