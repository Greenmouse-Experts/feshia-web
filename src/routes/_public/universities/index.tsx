import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { useUniversities } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { PageLoader } from '@/components/layout/PageLoader'
import { UniversityFilters } from './-components/UniversityFilters'
import { UniversityGrid } from './-components/UniversityGrid'

const searchSchema = z.object({
  search: z.string().optional(),
  country: z.string().optional(),
})

export const Route = createFileRoute('/_public/universities/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: UniversitiesPage,
})

function UniversitiesPage() {
  const { search = '', country = 'ALL' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const universitiesQuery = useUniversities({ search, country })

  const updateSearch = (next: { search?: string; country?: string }) => {
    navigate({
      search: (prev) => ({
        search: next.search ?? prev.search,
        country: next.country ?? prev.country,
      }),
    })
  }

  return (
    <>
      <PublicPageBanner
        eyebrow="Cached Global Directory"
        title="University Directory"
        description="Search institutional records aggregated from Hipo, Univs, DEQAR, and Edlink with transparent source provenance."
        breadcrumbLabel="Universities"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <UniversityFilters
          search={search}
          country={country}
          onSearchChange={(val) => updateSearch({ search: val })}
          onCountryChange={(val) => updateSearch({ country: val })}
        />
        {universitiesQuery.isLoading ? (
          <PageLoader label="Searching cached university directory..." />
        ) : universitiesQuery.isError ? (
          <ErrorState
            title="Unable to load university directory"
            error={universitiesQuery.error}
            onRetry={() => universitiesQuery.refetch()}
          />
        ) : (
          <UniversityGrid
            universities={universitiesQuery.data ?? []}
            onResetFilters={() => updateSearch({ search: '', country: 'ALL' })}
          />
        )}
      </div>
    </>
  )
}
