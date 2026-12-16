import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, BookOpen, Coins, GraduationCap, ShieldAlert } from 'lucide-react'
import { useDestination } from '@/api/publicApi'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatUniversityLocation } from '@/lib/utils'
import { useUiStore } from '@/store/uiStore'
import { useUniversityGate } from '@/hooks/useUniversityGate'

export const Route = createFileRoute('/_public/destinations/$slug')({
  component: DestinationDetailPage,
})

function DestinationDetailPage() {
  const { slug } = Route.useParams()
  const { data, isLoading, isError, error, refetch } = useDestination(slug)
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)
  const { handleDetailsClick } = useUniversityGate()

  if (isLoading) return <PageLoader label="Loading destination guide..." />
  if (isError || !data) {
    return (
      <>
        <div className="h-20 bg-[#141419]" />
        <div className="mx-auto max-w-4xl px-4 py-16">
          <ErrorState
            title="Unable to load study destination"
            error={error}
            onRetry={() => refetch()}
            backTo="/destinations"
            backLabel="All Destinations"
          />
        </div>
      </>
    )
  }

  const { destination, universities } = data

  return (
    <>
      <div className="h-20 bg-[#141419]" />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Link
        to="/destinations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Study Destinations
      </Link>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="relative h-56 sm:h-72 bg-slate-900">
          <img
            src={destination.imageUrl}
            alt={destination.country}
            className="h-full w-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between text-white">
            <div>
              <h1 className="text-3xl font-bold">{destination.country}</h1>
              <p className="mt-1 text-sm text-slate-200">{destination.tagline}</p>
            </div>
            <Button
              variant="accent"
              onClick={() =>
                openEnquiryModal({
                  source: 'DESTINATION_PAGE',
                  destinationCountry: destination.country.split(' (')[0],
                })
              }
            >
              Enquire About {destination.country.split(' (')[0]}
            </Button>
          </div>
        </div>
        <div className="p-6">
          <p className="text-sm leading-relaxed text-foreground">{destination.description}</p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Coins className="h-4 w-4 text-accent" /> Tuition Considerations
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{destination.tuitionInfo}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-accent" /> Cost of Living
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{destination.costOfLiving}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GraduationCap className="h-4 w-4 text-accent" /> Education Structure
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{destination.educationStructure}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-accent" /> Student Visa Guidance
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{destination.visaGuidance}</CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">
          Universities in {destination.country.split(' (')[0]}
        </h2>
        {universities.length === 0 ? (
          <EmptyState
            title="No universities listed yet"
            description="Browse the full directory or talk to a consultant for institutions in this destination."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {universities.map((u) => (
              <Card key={u.id}>
                <CardContent className="flex items-center justify-between gap-4 p-5">
                  <div>
                    <h3 className="font-semibold">{u.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {formatUniversityLocation(u)}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link
                      to="/universities/$id"
                      params={{ id: u.id }}
                      onClick={(e) => handleDetailsClick(e, u)}
                    >
                      View
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      </div>
    </>
  )
}
