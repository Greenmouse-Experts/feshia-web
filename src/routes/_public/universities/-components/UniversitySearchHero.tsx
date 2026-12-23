import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Briefcase,
  Building2,
  Globe2,
  GraduationCap,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useCmsSection } from '@/api/publicApi'
import type { UniversitySearchLevel } from '@/api/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/store/uiStore'
import {
  CourseSearchBar,
  type CourseSearchQuery,
} from '../../-components/CourseSearchBar'

export type UniversitySearchMode =
  | 'universities'
  | 'courses'
  | 'careers'
  | 'destinations'

interface UniversitySearchHeroProps {
  mode: UniversitySearchMode
  keyword: string
  country?: string
  level?: UniversitySearchLevel
  onModeChange: (mode: UniversitySearchMode) => void
  onSubmitKeyword: (value: string) => void
  onCourseSearch: (query: CourseSearchQuery) => void
  onClearKeyword: () => void
}

const MODE_CONFIG: Array<{
  id: UniversitySearchMode
  label: string
  placeholder: string
  icon: typeof Building2
}> = [
  {
    id: 'universities',
    label: 'Universities',
    placeholder: 'Search universities by name, city, or keyword...',
    icon: Building2,
  },
  {
    id: 'courses',
    label: 'Courses',
    placeholder: 'Search courses or subjects (e.g. Computer Science, MBA)...',
    icon: GraduationCap,
  },
  {
    id: 'careers',
    label: 'Careers',
    placeholder: 'Search by career goal (e.g. Software Engineer, Nurse)...',
    icon: Briefcase,
  },
  {
    id: 'destinations',
    label: 'Destinations',
    placeholder: 'Filter study destinations by country...',
    icon: Globe2,
  },
]

const QUICK_SUGGESTIONS: Partial<Record<UniversitySearchMode, string[]>> = {
  courses: ['Computer Science', 'Data Science', 'Medicine', 'Business', 'Engineering'],
  careers: ['Software Engineer', 'Nurse', 'Data Analyst', 'Architect', 'Accountant'],
}

export function UniversitySearchHero({
  mode,
  keyword,
  country,
  level,
  onModeChange,
  onSubmitKeyword,
  onCourseSearch,
  onClearKeyword,
}: UniversitySearchHeroProps) {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)
  const openChat = useUiStore((s) => s.openChat)
  const heroQuery = useCmsSection('hero')
  const [draft, setDraft] = useState(keyword)

  const heroContent = heroQuery.data?.content
  const badge = heroContent?.badge?.trim() || heroContent?.eyebrow?.trim() || ''
  const headline = heroContent?.headline?.trim() || ''
  const subheadline = heroContent?.subheadline?.trim() || ''
  const secondaryCta =
    heroContent?.ctaSecondary?.trim() ||
    heroContent?.secondaryCta?.trim() ||
    'Talk to a Consultant'

  const renderHeadline = (text: string) =>
    text.split(/(FESHIA)/g).map((part, idx) =>
      part === 'FESHIA' ? (
        <span key={idx} className="text-accent">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      ),
    )

  useEffect(() => {
    setDraft(keyword)
  }, [keyword, mode])

  const activeConfig = MODE_CONFIG.find((item) => item.id === mode) ?? MODE_CONFIG[0]
  const suggestions = QUICK_SUGGESTIONS[mode]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmitKeyword(draft.trim())
  }

  const handleClear = () => {
    setDraft('')
    onClearKeyword()
  }

  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-accent/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-48 w-80 rounded-full bg-accent/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-28 pb-10 sm:px-6 sm:pt-32 lg:px-8 lg:pt-36 lg:pb-14">
        <div className="mx-auto max-w-3xl text-center">
          {badge && (
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-white/85">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              {badge}
            </p>
          )}
          {heroQuery.isLoading ? (
            <div className="space-y-3 py-2">
              <div className="mx-auto h-10 w-4/5 animate-pulse rounded-xl bg-white/15 sm:h-11" />
              <div className="mx-auto h-4 w-2/3 animate-pulse rounded-lg bg-white/10" />
            </div>
          ) : (
            <>
              {headline && (
                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                  {renderHeadline(headline)}
                </h1>
              )}
              {subheadline && (
                <p className="mx-auto mt-3 max-w-2xl text-sm text-white/75 sm:text-base">
                  {subheadline}
                </p>
              )}
            </>
          )}
        </div>

        {/* AECC-style 3-field search bar for Courses, single keyword bar for other modes */}
        {mode === 'courses' ? (
          <CourseSearchBar
            subject={keyword}
            country={country}
            level={level}
            onSearch={onCourseSearch}
            className="mx-auto mt-8 max-w-5xl"
          />
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-8 max-w-3xl rounded-2xl border border-border bg-card p-2 text-card-foreground shadow-2xl shadow-black/25"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={activeConfig.placeholder}
                  aria-label={activeConfig.placeholder}
                  className="h-12 w-full rounded-xl bg-transparent pr-10 pl-11 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-base"
                />
                {draft && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="h-11 rounded-xl px-6 font-semibold sm:h-12"
              >
                Search
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        )}

        {/* Quick suggestions for courses / careers */}
        {suggestions && suggestions.length > 0 && (
          <div className="mx-auto mt-3 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-white/60">Popular:</span>
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setDraft(term)
                  onSubmitKeyword(term)
                }}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/85 transition-colors hover:border-accent/60 hover:bg-accent/15 hover:text-white"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {/* 4 mode switcher cards */}
        <div className="mx-auto mt-7 grid max-w-4xl grid-cols-2 gap-3 lg:grid-cols-4">
          {MODE_CONFIG.map((item) => {
            const Icon = item.icon
            const isActive = mode === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                className={cn(
                  'group flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition-all sm:px-4',
                  isActive
                    ? 'border-accent bg-accent/15 text-white shadow-lg shadow-accent/15 ring-1 ring-accent/50'
                    : 'border-white/12 bg-white/5 text-white/80 hover:border-white/25 hover:bg-white/10 hover:text-white',
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                      isActive
                        ? 'bg-accent text-white'
                        : 'bg-white/10 text-white/80 group-hover:bg-white/15',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[10px] font-medium tracking-wide text-white/60 uppercase">
                      Search by
                    </span>
                    <span className="block truncate text-sm font-semibold">{item.label}</span>
                  </div>
                </div>
                <ArrowRight
                  className={cn(
                    'hidden h-4 w-4 shrink-0 transition-transform sm:block',
                    isActive
                      ? 'text-accent'
                      : 'text-white/40 group-hover:translate-x-0.5 group-hover:text-white/80',
                  )}
                />
              </button>
            )
          })}
        </div>

        {/* Helper row */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-sm">
          <span className="text-white/70">Unsure where to start?</span>
          <button
            type="button"
            onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:border-accent hover:bg-accent hover:text-white"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {secondaryCta}
          </button>
          <button
            type="button"
            onClick={() => openChat()}
            className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/15 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ask FESHIA AI
          </button>
        </div>
      </div>
    </section>
  )
}
