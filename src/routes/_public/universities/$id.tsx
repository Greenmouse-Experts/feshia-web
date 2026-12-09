import { Link, createFileRoute } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Database,
  ExternalLink,
  Globe,
  MapPin,
} from 'lucide-react'
import { useUniversity } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import { useUiStore } from '@/store/uiStore'

export const Route = createFileRoute('/_public/universities/$id')({
  component: UniversityDetailPage,
})

function UniversityDetailPage() {
  const { id } = Route.useParams()
  const { data: uni, isLoading, isError, error, refetch } = useUniversity(id)
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  if (isLoading) return <PageLoader label="Loading university details..." />
  if (isError || !uni) {
    return (
      <>
        <div className="h-20 bg-[#141419]" />
        <div className="mx-auto max-w-4xl px-4 py-16">
          <ErrorState
            title="Unable to load university"
            error={error}
            onRetry={() => refetch()}
            backTo="/universities"
            backLabel="Back to Directory"
          />
        </div>
      </>
    )
  }

  return (
    <>
      <div className="h-20 bg-[#141419]" />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/universities"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to University Directory
      </Link>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="accent">{uni.country}</Badge>
                {uni.domain && <Badge variant="outline">{uni.domain}</Badge>}
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {uni.name}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {uni.stateProvince ?? 'Location unavailable'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {uni.website && (
                <Button asChild variant="outline">
                  <a href={uni.website} target="_blank" rel="noreferrer">
                    <Globe className="h-4 w-4" />
                    Official Website
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              )}
              <Button
                variant="accent"
                onClick={() =>
                  openEnquiryModal({
                    source: 'UNIVERSITY_KNOW_MORE',
                    universityId: uni.id,
                    universityName: uni.name,
                    destinationCountry: uni.country,
                  })
                }
              >
                Know More & Enquire
              </Button>
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Institutional Overview
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {uni.overview ?? 'Overview unavailable from public data source.'}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-accent" />
            Available Programmes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {uni.programmes.map((prog) => (
            <div
              key={prog.id}
              className="rounded-xl border border-border p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-foreground">{prog.courseName}</h3>
                <Badge variant="secondary">{prog.level}</Badge>
              </div>
              <div className="grid gap-3 pt-1 text-xs sm:grid-cols-3">
                <div>
                  <span className="font-medium text-muted-foreground">Tuition: </span>
                  <span className={prog.tuition ? 'text-foreground' : 'text-amber-700 italic'}>
                    {prog.tuition ?? 'Unavailable (verify with advisor)'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">Intakes: </span>
                  <span className={prog.intakes ? 'text-foreground' : 'text-amber-700 italic'}>
                    {prog.intakes ?? 'Unavailable'}
                  </span>
                </div>
                <div>
                  <Button
                    size="sm"
                    variant="link"
                    className="h-auto p-0 text-xs"
                    onClick={() =>
                      openEnquiryModal({
                        source: 'UNIVERSITY_KNOW_MORE',
                        universityId: uni.id,
                        universityName: uni.name,
                        destinationCountry: uni.country,
                        programmeInterest: prog.courseName,
                      })
                    }
                  >
                    Enquire about this course →
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                <span className="font-medium">Requirements: </span>
                {prog.requirements ?? 'Unavailable from public API — speak with a FESHIA consultant.'}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="bg-secondary/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Database className="h-4 w-4 text-accent" />
            Data Source Provenance & Transparency
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              Directory records are cached from approved public APIs. Where tuition fees or deadlines are missing, FESHIA marks them unavailable rather than fabricating data.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            {uni.sources.map((src) => (
              <a
                key={src.id}
                href={src.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-foreground hover:text-accent"
              >
                <span>{src.provider}</span>
                <span className="text-muted-foreground">• Synced {formatDate(src.lastSyncedAt)}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
      </div>
    </>
  )
}
