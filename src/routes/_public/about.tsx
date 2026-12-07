import { createFileRoute } from '@tanstack/react-router'
import { Compass, Eye, HeartHandshake, Target } from 'lucide-react'
import { useCmsSection } from '@/api/publicApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const Route = createFileRoute('/_public/about')({
  component: AboutPage,
})

function AboutPage() {
  const { data: section, isLoading } = useCmsSection('about_us')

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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <PageHeader
        title="About FESHIA"
        description="Powered by Edufacts Consulting and engineered by Greenmouse Technologies."
      />
      <div className="grid gap-6 md:grid-cols-2">
        {blocks.map((b) => {
          const Icon = b.icon
          return (
            <Card key={b.title}>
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
    </div>
  )
}
