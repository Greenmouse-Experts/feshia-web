import { useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, MapPin, SlidersHorizontal, X } from 'lucide-react'
import { z } from 'zod'
import { useDestinations, useUniversitiesPage } from '@/api/publicApi'
import type { UniversitySearchLevel } from '@/api/types'
import { Pagination } from '@/components/data-display/Pagination'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { STUDY_LEVEL_OPTIONS, UniversityFilters } from './-components/UniversityFilters'
import { UniversityGrid } from './-components/UniversityGrid'
import {
  UniversitySearchHero,
  type UniversitySearchMode,
} from './-components/UniversitySearchHero'
import type { CourseSearchQuery } from '../-components/CourseSearchBar'

const searchSchema = z.object({
  mode: z.enum(['universities', 'courses', 'careers', 'destinations']).optional(),
  search: z.string().optional(),
  subject: z.string().optional(),
  country: z.string().optional(),
  level: z
    .enum(['undergraduate', 'postgraduate', 'research', 'vocational', 'english'])
    .optional(),
  page: z.coerce.number().int().min(1).optional().catch(1),
})

type UniversitiesSearch = z.infer<typeof searchSchema>

export const Route = createFileRoute('/_public/universities/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: UniversitiesPage,
})

const MODE_LABELS: Record<UniversitySearchMode, string> = {
  universities: 'Universities',
  courses: 'Courses',
  careers: 'Careers',
  destinations: 'Destinations',
}

function getLevelLabel(level?: UniversitySearchLevel): string | undefined {
  if (!level) return undefined
  return STUDY_LEVEL_OPTIONS.find((opt) => opt.value === level)?.label ?? level
}

function UniversitiesPage() {
  const {
    mode: rawMode,
    search = '',
    subject = '',
    country,
    level,
    page = 1,
  } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [destinationFilter, setDestinationFilter] = useState('')

  const mode: UniversitySearchMode =
    rawMode ?? (subject ? 'courses' : 'universities')
  const normalizedCountry = country && country !== 'ALL' ? country : undefined
  const activeKeyword =
    mode === 'destinations'
      ? destinationFilter
      : mode === 'universities'
        ? search
        : subject

  const isDestinationsMode = mode === 'destinations'

  const universitiesQuery = useUniversitiesPage({
    search: mode === 'universities' ? search : undefined,
    subject: mode === 'courses' || mode === 'careers' ? subject : undefined,
    country: normalizedCountry,
    level,
    page,
    limit: 24,
  })

  const destinationsQuery = useDestinations()

  const filteredDestinations = useMemo(() => {
    const list = destinationsQuery.data ?? []
    const q = destinationFilter.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (dest) =>
        dest.country.toLowerCase().includes(q) ||
        dest.tagline.toLowerCase().includes(q) ||
        dest.description.toLowerCase().includes(q),
    )
  }, [destinationsQuery.data, destinationFilter])

  const updateSearch = (patch: Partial<UniversitiesSearch>) => {
    navigate({
      search: (prev) => {
        const next: UniversitiesSearch = {
          mode: 'mode' in patch ? patch.mode : prev.mode,
          search: 'search' in patch ? patch.search : prev.search,
          subject: 'subject' in patch ? patch.subject : prev.subject,
          country: 'country' in patch ? patch.country : prev.country,
          level: 'level' in patch ? patch.level : prev.level,
          page: patch.page ?? 1,
        }
        return {
          mode: next.mode || undefined,
          search: next.search?.trim() || undefined,
          subject: next.subject?.trim() || undefined,
          country: next.country && next.country !== 'ALL' ? next.country : undefined,
          level: next.level || undefined,
          page: next.page && next.page > 1 ? next.page : undefined,
        }
      },
    })
  }

  const handleModeChange = (nextMode: UniversitySearchMode) => {
    if (nextMode === 'destinations') {
      updateSearch({ mode: 'destinations', page: 1 })
      return
    }
    if (nextMode === 'universities') {
      updateSearch({
        mode: 'universities',
        subject: undefined,
        page: 1,
      })
      return
    }
    // courses or careers -> keep subject if already set, clear university search
    updateSearch({
      mode: nextMode,
      search: undefined,
      page: 1,
    })
  }

  const handleSubmitKeyword = (value: string) => {
    const trimmed = value.trim()
    if (mode === 'destinations') {
      setDestinationFilter(trimmed)
      return
    }
    if (mode === 'universities') {
      updateSearch({
        mode: 'universities',
        search: trimmed || undefined,
        subject: undefined,
        page: 1,
      })
      return
    }
    updateSearch({
      mode,
      subject: trimmed || undefined,
      search: undefined,
      page: 1,
    })
  }

  const handleCourseSearch = (query: CourseSearchQuery) => {
    updateSearch({
      mode: 'courses',
      subject: query.subject || undefined,
      country: query.country || undefined,
      level: query.level || undefined,
      search: undefined,
      page: 1,
    })
  }

  const handleClearKeyword = () => {
    if (mode === 'destinations') {
      setDestinationFilter('')
      return
    }
    if (mode === 'universities') {
      updateSearch({ search: undefined, page: 1 })
      return
    }
    updateSearch({ subject: undefined, page: 1 })
  }

  const handleClearAllFilters = () => {
    setDestinationFilter('')
    updateSearch({
      mode: undefined,
      search: undefined,
      subject: undefined,
      country: undefined,
      level: undefined,
      page: 1,
    })
  }

  const handleSelectDestination = (countryName: string) => {
    const cleaned = countryName.split(' (')[0].trim()
    setDestinationFilter('')
    updateSearch({
      mode: 'universities',
      country: cleaned,
      subject: undefined,
      page: 1,
    })
  }

  const activeFilterCount = [
    normalizedCountry,
    level,
    mode === 'universities' ? search.trim() : subject.trim(),
  ].filter(Boolean).length

  const hasActiveFilters = activeFilterCount > 0 || mode !== 'universities'
  const totalCount =
    universitiesQuery.data?.meta?.total ?? universitiesQuery.data?.items.length ?? 0

  return (
    <div className="min-h-screen bg-background">
      <UniversitySearchHero
        mode={mode}
        keyword={activeKeyword}
        country={normalizedCountry}
        level={level}
        onModeChange={handleModeChange}
        onSubmitKeyword={handleSubmitKeyword}
        onCourseSearch={handleCourseSearch}
        onClearKeyword={handleClearKeyword}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {isDestinationsMode ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  Browse by Study Destination
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose a destination to explore verified universities in that country.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleModeChange('universities')}
              >
                Back to all universities
              </Button>
            </div>

            {destinationsQuery.isLoading ? (
              <PageLoader label="Loading study destinations..." />
            ) : destinationsQuery.isError ? (
              <ErrorState
                title="Unable to load study destinations"
                error={destinationsQuery.error}
                onRetry={() => destinationsQuery.refetch()}
              />
            ) : filteredDestinations.length === 0 ? (
              <EmptyState
                title="No matching destinations found"
                description="Try clearing your search term to see all featured destinations."
                action={
                  <Button variant="outline" onClick={() => setDestinationFilter('')}>
                    Show all destinations
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredDestinations.map((dest) => (
                  <button
                    key={dest.id ?? dest.slug}
                    type="button"
                    onClick={() => handleSelectDestination(dest.country)}
                    className="group overflow-hidden rounded-2xl border border-border bg-card text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-lg"
                  >
                    <div className="relative h-44 w-full overflow-hidden bg-muted">
                      {dest.imageUrl && (
                        <img
                          src={dest.imageUrl}
                          alt={dest.country}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                      <div className="absolute right-4 bottom-3 left-4 flex items-end justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-white/85">
                            <MapPin className="h-3.5 w-3.5 text-accent" />
                            Study in
                          </span>
                          <h3 className="text-lg font-bold text-white">{dest.country}</h3>
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition-colors group-hover:bg-accent">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {dest.tagline ??
                          `Explore verified universities and programmes in ${dest.country}.`}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            {/* Mobile filter toggle */}
            <div className="flex items-center justify-between lg:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="gap-2"
              >
                <SlidersHorizontal className="h-4 w-4 text-accent" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Left sticky filter sidebar */}
            <div
              className={cn(
                'lg:sticky lg:top-24 lg:block lg:w-72 lg:shrink-0',
                mobileFiltersOpen ? 'block' : 'hidden',
              )}
            >
              <UniversityFilters
                country={normalizedCountry}
                level={level}
                hasActiveFilters={hasActiveFilters}
                onCountryChange={(val) => updateSearch({ country: val, page: 1 })}
                onLevelChange={(val) => updateSearch({ level: val, page: 1 })}
                onClearAll={handleClearAllFilters}
              />
            </div>

            {/* Right results area */}
            <div className="min-w-0 flex-1 space-y-5">
              {/* Results toolbar */}
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {universitiesQuery.isLoading ? (
                      'Loading universities...'
                    ) : (
                      <>
                        Showing{' '}
                        <span className="font-bold text-foreground">
                          {totalCount.toLocaleString()}
                        </span>{' '}
                        {totalCount === 1 ? 'university' : 'universities'}
                      </>
                    )}
                  </p>
                  <span className="hidden text-muted-foreground sm:inline">•</span>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                    {MODE_LABELS[mode]} mode
                  </span>
                </div>

                {/* Active filter chips */}
                {activeFilterCount > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {mode === 'universities' && search.trim() && (
                      <button
                        type="button"
                        onClick={() => updateSearch({ search: undefined, page: 1 })}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent/50"
                      >
                        <span className="text-muted-foreground">Query:</span>
                        <span>{search.trim()}</span>
                        <X className="h-3 w-3 text-muted-foreground" />
                      </button>
                    )}
                    {(mode === 'courses' || mode === 'careers') && subject.trim() && (
                      <button
                        type="button"
                        onClick={() => updateSearch({ subject: undefined, page: 1 })}
                        className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:border-accent"
                      >
                        <span>
                          {mode === 'careers' ? 'Career' : 'Course'}: {subject.trim()}
                        </span>
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    {normalizedCountry && (
                      <button
                        type="button"
                        onClick={() => updateSearch({ country: undefined, page: 1 })}
                        className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground transition-opacity hover:opacity-90"
                      >
                        <span>{normalizedCountry}</span>
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    {level && (
                      <button
                        type="button"
                        onClick={() => updateSearch({ level: undefined, page: 1 })}
                        className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground transition-opacity hover:opacity-90"
                      >
                        <span>{getLevelLabel(level)}</span>
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {universitiesQuery.isLoading ? (
                <PageLoader label="Loading institution directory..." />
              ) : universitiesQuery.isError ? (
                <ErrorState
                  title="Unable to load institution directory"
                  error={universitiesQuery.error}
                  onRetry={() => universitiesQuery.refetch()}
                />
              ) : (
                <>
                  <UniversityGrid
                    universities={universitiesQuery.data?.items ?? []}
                    onResetFilters={handleClearAllFilters}
                  />
                  <Pagination meta={universitiesQuery.data?.meta} />
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
