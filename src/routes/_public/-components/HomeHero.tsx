import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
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
} from './CourseSearchBar'

export type SearchHeroMode =
  | 'universities'
  | 'courses'
  | 'careers'
  | 'destinations'

export interface HomeHeroProps {
  mode?: SearchHeroMode
  keyword?: string
  country?: string
  level?: UniversitySearchLevel
  onModeChange?: (mode: SearchHeroMode) => void
  onSubmitKeyword?: (value: string) => void
  onCourseSearch?: (query: CourseSearchQuery) => void
  onClearKeyword?: () => void
  showPrimaryCta?: boolean
}

const HERO_SLIDES = [
  {
    word: 'universities',
    image:
      'https://res.cloudinary.com/greenmouse-tech/image/upload/v1750798784/feshia%20Images/ee_xqsqvy.png',
  },
  {
    word: 'countries',
    image:
      'https://res.cloudinary.com/greenmouse-tech/image/upload/v1750798784/feshia%20Images/e_phuaht.png',
  },
  {
    word: 'courses',
    image:
      'https://res.cloudinary.com/greenmouse-tech/image/upload/v1750798783/feshia%20Images/f485edaabae2d8781953e293e65c57b7_u0fjuq.png',
  },
] as const

const MODE_CONFIG: Array<{
  id: SearchHeroMode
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

const QUICK_SUGGESTIONS: Partial<Record<SearchHeroMode, string[]>> = {
  courses: ['Computer Science', 'Data Science', 'Medicine', 'Business', 'Engineering'],
  careers: ['Software Engineer', 'Nurse', 'Data Analyst', 'Architect', 'Accountant'],
}

export function HomeHero({
  mode: controlledMode,
  keyword = '',
  country,
  level,
  onModeChange,
  onSubmitKeyword,
  onCourseSearch,
  onClearKeyword,
  showPrimaryCta = false,
}: HomeHeroProps = {}) {
  const navigate = useNavigate()
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)
  const openChat = useUiStore((s) => s.openChat)
  const heroQuery = useCmsSection('hero')
  const [internalMode, setInternalMode] = useState<SearchHeroMode>('courses')
  const [draft, setDraft] = useState(keyword)
  const [slideIdx, setSlideIdx] = useState(0)

  const mode = controlledMode ?? internalMode

  const heroContent = heroQuery.data?.content
  const badge = heroContent?.badge?.trim() || heroContent?.eyebrow?.trim() || ''
  const headline = heroContent?.headline?.trim() || ''
  const subheadline = heroContent?.subheadline?.trim() || ''
  const primaryCta =
    heroContent?.ctaPrimary?.trim() ||
    heroContent?.primaryCta?.trim() ||
    heroContent?.ctaLabel?.trim() ||
    ''
  const secondaryCta =
    heroContent?.ctaSecondary?.trim() ||
    heroContent?.secondaryCta?.trim() ||
    'Talk to a Consultant'
  const customHeroImage =
    heroContent?.backgroundImage?.trim() || heroContent?.imageUrl?.trim()
  const slides = customHeroImage
    ? [{ word: 'featured', image: customHeroImage }, ...HERO_SLIDES]
    : HERO_SLIDES

  useEffect(() => {
    setDraft(keyword)
  }, [keyword, mode])

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [slides.length])

  useEffect(() => {
    if (slideIdx >= slides.length) {
      setSlideIdx(0)
    }
  }, [slideIdx, slides.length])

  const activeConfig = MODE_CONFIG.find((item) => item.id === mode) ?? MODE_CONFIG[0]
  const suggestions = QUICK_SUGGESTIONS[mode]

  const handleModeSelect = (nextMode: SearchHeroMode) => {
    if (onModeChange) {
      onModeChange(nextMode)
      return
    }
    setInternalMode(nextMode)
    setDraft('')
  }

  const handleCourseSearch = (query: CourseSearchQuery) => {
    if (onCourseSearch) {
      onCourseSearch(query)
      return
    }
    void navigate({
      to: '/universities',
      search: {
        mode: 'courses',
        subject: query.subject || undefined,
        country: query.country || undefined,
        level: query.level || undefined,
        page: 1,
      },
    })
  }

  const handleKeywordSubmit = (value: string) => {
    const trimmed = value.trim()
    if (onSubmitKeyword) {
      onSubmitKeyword(trimmed)
      return
    }
    if (mode === 'courses' || mode === 'careers') {
      void navigate({
        to: '/universities',
        search: {
          mode,
          subject: trimmed || undefined,
          page: 1,
        },
      })
      return
    }
    void navigate({
      to: '/universities',
      search: {
        mode,
        search: trimmed || undefined,
        page: 1,
      },
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleKeywordSubmit(draft)
  }

  const handleClear = () => {
    setDraft('')
    onClearKeyword?.()
  }

  const renderHeadline = (text: string) =>
    text.split(/(FESHIA)/g).map((part, idx) =>
      part === 'FESHIA' ? (
        <span key={idx} className="text-[#ED268F]">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      ),
    )

  return (
    <section className="relative overflow-hidden bg-[#111115] text-white">
      {/* Visible rotating hero background images */}
      {slides.map((slide, idx) => (
        <img
          key={`${slide.word}-${idx}`}
          src={slide.image}
          alt={`Study abroad ${slide.word}`}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            idx === slideIdx ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {/* Directional scrim for text legibility while keeping the background photo clear */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#111115]/80 via-[#111115]/60 to-[#111115]/85" />

      <div className="relative mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-6 sm:pt-32 lg:px-8 lg:pt-36 lg:pb-14">
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          {badge && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ED268F]/50 bg-[#111115]/60 px-3.5 py-1 text-xs font-semibold text-pink-200 backdrop-blur-xs">
              <Globe2 className="h-3.5 w-3.5 text-[#ED268F]" />
              {badge}
            </div>
          )}

          {heroQuery.isLoading ? (
            <div className="space-y-3 py-2">
              <div className="mx-auto h-10 w-4/5 animate-pulse rounded-xl bg-white/15 sm:h-12" />
              <div className="mx-auto h-5 w-2/3 animate-pulse rounded-lg bg-white/10" />
            </div>
          ) : (
            <>
              {headline && (
                <h1 className="text-3xl font-extrabold tracking-tight leading-[1.12] drop-shadow-sm sm:text-4xl lg:text-5xl">
                  {renderHeadline(headline)}
                </h1>
              )}
              {subheadline && (
                <p className="mx-auto max-w-2xl text-sm leading-relaxed text-zinc-100 drop-shadow-xs sm:text-base lg:text-lg">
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
            onSearch={handleCourseSearch}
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
            <span className="text-xs text-white/75">Popular:</span>
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setDraft(term)
                  handleKeywordSubmit(term)
                }}
                className="rounded-full border border-white/20 bg-[#111115]/45 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-xs transition-colors hover:border-[#ED268F]/70 hover:bg-[#ED268F]/25 hover:text-white"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {/* 4 "Search by" mode switcher cards */}
        <div className="mx-auto mt-7 grid max-w-4xl grid-cols-2 gap-3 lg:grid-cols-4">
          {MODE_CONFIG.map((item) => {
            const Icon = item.icon
            const isActive = mode === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeSelect(item.id)}
                className={cn(
                  'group flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left shadow-lg backdrop-blur-xs transition-all hover:-translate-y-0.5 sm:px-4',
                  isActive
                    ? 'border-[#ED268F] bg-[#ED268F]/20 text-white ring-1 ring-[#ED268F]/60'
                    : 'border-white/20 bg-white/95 text-foreground hover:border-[#ED268F]/60 hover:shadow-xl',
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
                      isActive
                        ? 'bg-[#ED268F] text-white'
                        : 'bg-accent/10 text-accent group-hover:bg-accent group-hover:text-white',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <span
                      className={cn(
                        'block text-[10px] font-medium tracking-wide uppercase',
                        isActive ? 'text-pink-100' : 'text-muted-foreground',
                      )}
                    >
                      Search by
                    </span>
                    <span className="block truncate text-sm font-bold">{item.label}</span>
                  </div>
                </div>
                <ArrowRight
                  className={cn(
                    'hidden h-4 w-4 shrink-0 transition-transform sm:block',
                    isActive
                      ? 'text-pink-200'
                      : 'text-muted-foreground group-hover:translate-x-0.5 group-hover:text-accent',
                  )}
                />
              </button>
            )
          })}
        </div>

        {/* Action & helper row driven by CMS CTAs */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
          {showPrimaryCta && primaryCta && (
            <Button asChild size="lg" variant="accent" className="rounded-full">
              <Link to="/universities">
                {primaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
          <span className="text-white/80">Unsure where to start?</span>
          {secondaryCta && (
            <button
              type="button"
              onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-[#111115]/45 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:border-[#ED268F] hover:bg-[#ED268F] hover:text-white"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {secondaryCta}
            </button>
          )}
          <button
            type="button"
            onClick={() => openChat()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#ED268F]/60 bg-[#ED268F]/20 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-[#ED268F] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ask FESHIA AI
          </button>
        </div>
      </div>
    </section>
  )
}
