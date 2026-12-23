import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  GraduationCap,
  History,
  MapPin,
  X,
} from 'lucide-react'
import { usePublicCountriesDirectory } from '@/api/publicApi'
import type { UniversitySearchLevel } from '@/api/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { STUDY_LEVEL_OPTIONS } from '../universities/-components/UniversityFilters'

export interface CourseSearchQuery {
  subject?: string
  country?: string
  level?: UniversitySearchLevel
}

export interface RecentCourseSearch extends CourseSearchQuery {
  label: string
  timestamp: number
}

const RECENT_SEARCHES_KEY = 'feshia_recent_searches'
const MAX_RECENT_SEARCHES = 4

const POPULAR_STUDY_AREAS = [
  'Computer Science',
  'Data Science',
  'Business & Management',
  'Medicine',
  'Engineering',
  'Cybersecurity',
  'Artificial Intelligence',
  'Nursing',
  'Law',
  'Accounting & Finance',
  'Architecture',
  'Public Health',
]

function buildSearchLabel(query: CourseSearchQuery): string {
  const levelLabel = query.level
    ? STUDY_LEVEL_OPTIONS.find((opt) => opt.value === query.level)?.label ?? query.level
    : ''
  const subjectPart = query.subject?.trim()
  const countryPart = query.country?.trim()

  const head = [subjectPart ? `${subjectPart} courses` : levelLabel ? `${levelLabel} courses` : 'All courses']
  if (subjectPart && levelLabel) {
    head[0] = `${subjectPart} (${levelLabel})`
  }
  if (countryPart) {
    return `${head[0]} in ${countryPart}`
  }
  return head[0]
}

export function loadRecentSearches(): RecentCourseSearch[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is RecentCourseSearch => Boolean(item && typeof item.label === 'string'))
      .slice(0, MAX_RECENT_SEARCHES)
  } catch {
    return []
  }
}

export function saveRecentSearch(query: CourseSearchQuery): RecentCourseSearch[] {
  if (typeof window === 'undefined') return []
  const cleaned: CourseSearchQuery = {
    subject: query.subject?.trim() || undefined,
    country: query.country?.trim() || undefined,
    level: query.level || undefined,
  }
  if (!cleaned.subject && !cleaned.country && !cleaned.level) {
    return loadRecentSearches()
  }
  const entry: RecentCourseSearch = {
    ...cleaned,
    label: buildSearchLabel(cleaned),
    timestamp: Date.now(),
  }
  const existing = loadRecentSearches().filter((item) => item.label !== entry.label)
  const next = [entry, ...existing].slice(0, MAX_RECENT_SEARCHES)
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
  return next
}

export function clearRecentSearchesStorage() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY)
  } catch {
    // Ignore storage errors.
  }
}

interface CourseSearchBarProps {
  subject?: string
  country?: string
  level?: UniversitySearchLevel
  onSearch: (query: CourseSearchQuery) => void
  className?: string
  showRecent?: boolean
}

type OpenDropdown = 'subject' | 'country' | 'level' | null

export function CourseSearchBar({
  subject = '',
  country = '',
  level,
  onSearch,
  className,
  showRecent = true,
}: CourseSearchBarProps) {
  const { data: directory } = usePublicCountriesDirectory()
  const containerRef = useRef<HTMLFormElement>(null)

  const [subjectDraft, setSubjectDraft] = useState(subject)
  const [countryDraft, setCountryDraft] = useState(country)
  const [countrySearch, setCountrySearch] = useState(country)
  const [levelDraft, setLevelDraft] = useState<UniversitySearchLevel | ''>(level ?? '')
  const [openDropdown, setOpenDropdown] = useState<OpenDropdown>(null)
  const [recentSearches, setRecentSearches] = useState<RecentCourseSearch[]>([])

  useEffect(() => {
    setSubjectDraft(subject)
  }, [subject])

  useEffect(() => {
    setCountryDraft(country)
    setCountrySearch(country)
  }, [country])

  useEffect(() => {
    setLevelDraft(level ?? '')
  }, [level])

  useEffect(() => {
    if (showRecent) {
      setRecentSearches(loadRecentSearches())
    }
  }, [showRecent])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpenDropdown(null)
        setCountrySearch((prev) => (prev === countryDraft ? prev : countryDraft))
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [countryDraft])

  const filteredSubjects = useMemo(() => {
    const q = subjectDraft.trim().toLowerCase()
    if (!q) return POPULAR_STUDY_AREAS
    return POPULAR_STUDY_AREAS.filter((item) => item.toLowerCase().includes(q))
  }, [subjectDraft])

  const countryOptions = useMemo(() => {
    const all = directory?.countries ?? []
    const featured = directory?.featuredCountries ?? []
    const countMap = new Map(
      (directory?.allDirectoryCountries ?? []).map((item) => [item.country, item.count]),
    )
    const ordered = Array.from(new Set([...featured, ...all]))
    const q = countrySearch.trim().toLowerCase()
    const matches =
      q && openDropdown === 'country'
        ? ordered.filter((c) => c.toLowerCase().includes(q))
        : ordered
    return matches.slice(0, 40).map((name) => ({
      name,
      count: countMap.get(name),
    }))
  }, [directory, countrySearch, openDropdown])

  const selectedLevelLabel = levelDraft
    ? STUDY_LEVEL_OPTIONS.find((opt) => opt.value === levelDraft)?.label ?? levelDraft
    : ''

  const executeSearch = (query: CourseSearchQuery) => {
    const normalized: CourseSearchQuery = {
      subject: query.subject?.trim() || undefined,
      country: query.country?.trim() || undefined,
      level: query.level || undefined,
    }
    const nextRecent = saveRecentSearch(normalized)
    if (showRecent) {
      setRecentSearches(nextRecent)
    }
    setOpenDropdown(null)
    onSearch(normalized)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const resolvedCountry = countryDraft || countrySearch.trim()
    executeSearch({
      subject: subjectDraft,
      country: resolvedCountry || undefined,
      level: levelDraft || undefined,
    })
  }

  return (
    <form
      ref={containerRef}
      onSubmit={handleSubmit}
      className={cn(
        'rounded-2xl border border-border bg-card text-card-foreground shadow-2xl shadow-black/25',
        className,
      )}
    >
      <div className="grid gap-2.5 p-2.5 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-center">
        {/* Field 1: Study Area / Course */}
        <div className="relative">
          <div
            className={cn(
              'flex h-12 items-center gap-2.5 rounded-xl bg-secondary/55 px-3.5 transition-all',
              openDropdown === 'subject' && 'bg-card ring-2 ring-accent/45',
            )}
          >
            <BookOpen className="h-4 w-4 shrink-0 text-accent" />
            <input
              type="text"
              value={subjectDraft}
              onFocus={() => setOpenDropdown('subject')}
              onChange={(e) => {
                setSubjectDraft(e.target.value)
                setOpenDropdown('subject')
              }}
              placeholder="What do you want to study?"
              aria-label="What do you want to study?"
              className="w-full min-w-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {subjectDraft && (
              <button
                type="button"
                aria-label="Clear study area"
                onClick={() => setSubjectDraft('')}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {openDropdown === 'subject' && (
            <div className="absolute right-0 left-0 z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-xl">
              <p className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                Trending study areas
              </p>
              {filteredSubjects.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setOpenDropdown(null)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-foreground hover:bg-secondary cursor-pointer"
                >
                  <span>Search &ldquo;{subjectDraft.trim()}&rdquo;</span>
                  <ArrowRight className="h-3.5 w-3.5 text-accent" />
                </button>
              ) : (
                filteredSubjects.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => {
                      setSubjectDraft(area)
                      setOpenDropdown('country')
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary cursor-pointer',
                      subjectDraft === area && 'bg-accent/10 font-semibold text-accent',
                    )}
                  >
                    <span>{area}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Field 2: Destination Country */}
        <div className="relative">
          <div
            className={cn(
              'flex h-12 items-center gap-2.5 rounded-xl bg-secondary/55 px-3.5 transition-all',
              openDropdown === 'country' && 'bg-card ring-2 ring-accent/45',
            )}
          >
            <MapPin className="h-4 w-4 shrink-0 text-accent" />
            <input
              type="text"
              value={openDropdown === 'country' ? countrySearch : countryDraft}
              onFocus={() => {
                setCountrySearch('')
                setOpenDropdown('country')
              }}
              onChange={(e) => {
                setCountrySearch(e.target.value)
                setOpenDropdown('country')
              }}
              placeholder="Where do you want to study?"
              aria-label="Where do you want to study?"
              className="w-full min-w-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {countryDraft ? (
              <button
                type="button"
                aria-label="Clear destination"
                onClick={() => {
                  setCountryDraft('')
                  setCountrySearch('')
                }}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
          </div>

          {openDropdown === 'country' && (
            <div className="absolute right-0 left-0 z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setCountryDraft('')
                  setCountrySearch('')
                  setOpenDropdown('level')
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary cursor-pointer',
                  !countryDraft && 'bg-accent/10 font-semibold text-accent',
                )}
              >
                <span>Explore everywhere</span>
              </button>
              {countryOptions.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setCountryDraft(item.name)
                    setCountrySearch(item.name)
                    setOpenDropdown('level')
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary cursor-pointer',
                    countryDraft === item.name && 'bg-accent/10 font-semibold text-accent',
                  )}
                >
                  <span className="truncate">{item.name}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="ml-2 shrink-0 text-[11px] text-muted-foreground">
                      {item.count.toLocaleString()}
                    </span>
                  )}
                </button>
              ))}
              {countryOptions.length === 0 && (
                <p className="px-2.5 py-3 text-center text-xs text-muted-foreground">
                  No matching destinations
                </p>
              )}
            </div>
          )}
        </div>

        {/* Field 3: Study Level */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenDropdown((prev) => (prev === 'level' ? null : 'level'))}
            aria-label="What level do you want to study?"
            className={cn(
              'flex h-12 w-full items-center justify-between gap-2.5 rounded-xl bg-secondary/55 px-3.5 text-left text-sm transition-all cursor-pointer',
              openDropdown === 'level' && 'bg-card ring-2 ring-accent/45',
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <GraduationCap className="h-4 w-4 shrink-0 text-accent" />
              <span
                className={cn(
                  'truncate',
                  selectedLevelLabel ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {selectedLevelLabel || 'What level do you want to study?'}
              </span>
            </span>
            {levelDraft ? (
              <span
                role="button"
                tabIndex={0}
                aria-label="Clear study level"
                onClick={(e) => {
                  e.stopPropagation()
                  setLevelDraft('')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation()
                    e.preventDefault()
                    setLevelDraft('')
                  }
                }}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
          </button>

          {openDropdown === 'level' && (
            <div className="absolute right-0 left-0 z-40 mt-2 rounded-xl border border-border bg-card p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setLevelDraft('')
                  setOpenDropdown(null)
                }}
                className={cn(
                  'flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary cursor-pointer',
                  !levelDraft && 'bg-accent/10 font-semibold text-accent',
                )}
              >
                Any level
              </button>
              {STUDY_LEVEL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setLevelDraft(opt.value)
                    setOpenDropdown(null)
                  }}
                  className={cn(
                    'flex w-full items-center rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary cursor-pointer',
                    levelDraft === opt.value && 'bg-accent/10 font-semibold text-accent',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Submit */}
        <Button
          type="submit"
          variant="accent"
          size="lg"
          className="h-12 w-full rounded-xl px-7 font-semibold lg:w-auto"
        >
          Search
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Recent searches bar */}
      {showRecent && recentSearches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/80 px-4 py-3">
          <span className="text-xs font-semibold text-foreground">Recent searches</span>
          {recentSearches.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => executeSearch(item)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:bg-secondary/70 cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{item.label}</span>
              <ArrowRight className="h-3 w-3 text-muted-foreground" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              clearRecentSearchesStorage()
              setRecentSearches([])
            }}
            className="ml-auto text-xs font-medium text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}
    </form>
  )
}
