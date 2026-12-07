import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Globe2, Search, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useUiStore } from '@/store/uiStore'

interface HomeHeroProps {
  headline: string
  subheadline: string
  primaryCta: string
  secondaryCta: string
}

const ROTATING_WORDS = ['universities', 'countries', 'courses'] as const

export function HomeHero({
  subheadline,
  primaryCta,
  secondaryCta,
}: HomeHeroProps) {
  const navigate = useNavigate()
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)
  const [wordIdx, setWordIdx] = useState(0)
  const [searchText, setSearchText] = useState('')
  const [country, setCountry] = useState('ALL')

  useEffect(() => {
    const timer = setInterval(() => {
      setWordIdx((prev) => (prev + 1) % ROTATING_WORDS.length)
    }, 3800)
    return () => clearInterval(timer)
  }, [])

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault()
    navigate({
      to: '/universities',
      search: {
        search: searchText.trim() || undefined,
        country: country === 'ALL' ? undefined : country,
      },
    })
  }

  return (
    <section className="relative overflow-hidden bg-[#111115] text-white">
      {/* Background video with FESHIA fallback poster image */}
      <video
        autoPlay
        loop
        muted
        playsInline
        poster="https://res.cloudinary.com/greenmouse-tech/image/upload/v1750798783/feshia%20Images/f485edaabae2d8781953e293e65c57b7_u0fjuq.png"
        className="absolute inset-0 h-full w-full object-cover opacity-30"
      >
        <source
          src="https://assets.mixkit.co/videos/preview/mixkit-students-walking-in-a-university-campus-4519-large.mp4"
          type="video/mp4"
        />
      </video>
      <div className="absolute inset-0 bg-gradient-to-br from-[#111115]/95 via-[#1e1019]/85 to-[#ED268F]/35" />

      <div className="relative mx-auto max-w-7xl px-4 py-18 sm:px-6 sm:py-24 lg:px-8">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ED268F]/40 bg-[#ED268F]/15 px-3.5 py-1 text-xs font-semibold text-pink-200">
            <Globe2 className="h-3.5 w-3.5 text-[#ED268F]" />
            Edufacts Consulting • Global Study Abroad Platform
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
            Explore{' '}
            <span className="text-[#ED268F]">{ROTATING_WORDS[wordIdx]}</span>{' '}
            that match your global career aspirations.
          </h1>

          <p className="max-w-2xl text-base text-zinc-200 sm:text-lg leading-relaxed">
            {subheadline}
          </p>

          {/* Integrated Quick Search Bar (merged from feshia-old SearchBar) */}
          <form
            onSubmit={handleQuickSearch}
            className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/95 p-2.5 text-foreground shadow-2xl backdrop-blur-md sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search universities or courses (e.g. UCL, Data Science)..."
                className="border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
              />
            </div>
            <div className="w-full sm:w-48">
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger className="border-0 bg-secondary/70">
                  <SelectValue placeholder="All Destinations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Destinations</SelectItem>
                  <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                  <SelectItem value="United States">USA</SelectItem>
                  <SelectItem value="Canada">Canada</SelectItem>
                  <SelectItem value="Germany">Germany</SelectItem>
                  <SelectItem value="China">China</SelectItem>
                  <SelectItem value="Russia">Russia</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" variant="accent" className="rounded-xl px-6">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" variant="accent" className="rounded-full">
              <Link to="/universities">
                {primaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-full border-white/30 bg-white/10 text-white hover:bg-[#ED268F] hover:border-[#ED268F] hover:text-white"
              onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
            >
              {secondaryCta}
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="text-pink-200 hover:bg-white/10 hover:text-white"
            >
              <Link to="/ai-search">
                <Sparkles className="h-4 w-4 text-[#ED268F]" />
                Try AI Deep Search
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
