import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useDestinations } from '@/api/publicApi'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent } from '@/components/ui/card'

export const Route = createFileRoute('/_public/destinations/')({
  component: DestinationsPage,
})

function DestinationsPage() {
  const { data: destinations, isLoading, isError, error, refetch } = useDestinations()

  if (isLoading) return <PageLoader label="Loading study destinations..." />

  return (
    <>
      <PublicPageBanner
        eyebrow="Global Study Guides"
        title="Study Destinations"
        description="Explore tuition ranges, living costs, education structures, and student visa guidance across our supported countries."
        breadcrumbLabel="Study Destinations"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {isError ? (
          <ErrorState
            title="Unable to load study destinations"
            error={error}
            onRetry={() => refetch()}
          />
        ) : (destinations ?? []).length === 0 ? (
          <EmptyState
            title="No study destinations found"
            description="Check back soon for updated country study guides."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(destinations ?? []).map((dest) => (
              <Link
                key={dest.id}
                to="/destinations/$slug"
                params={{ slug: dest.slug }}
                className="group"
              >
                <Card className="h-full overflow-hidden transition-all group-hover:border-[#ED268F]/40 group-hover:shadow-md">
                  <div className="aspect-[16/9] overflow-hidden bg-zinc-200">
                    <img
                      src={dest.imageUrl}
                      alt={dest.country}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <CardContent className="p-5 space-y-2">
                    <h3 className="text-lg font-bold group-hover:text-accent">{dest.country}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">{dest.description}</p>
                    <div className="pt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      Explore Guide <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
