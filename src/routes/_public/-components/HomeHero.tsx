import { Link } from '@tanstack/react-router'
import { ArrowRight, Globe2, Search, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/store/uiStore'

interface HomeHeroProps {
  headline: string
  subheadline: string
  primaryCta: string
  secondaryCta: string
}

export function HomeHero({
  headline,
  subheadline,
  primaryCta,
  secondaryCta,
}: HomeHeroProps) {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  return (
    <section className="relative overflow-hidden bg-primary text-white">
      {/* Background video with fallback image (PRD Feature 1.1) */}
      <video
        autoPlay
        loop
        muted
        playsInline
        poster="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=80"
        className="absolute inset-0 h-full w-full object-cover opacity-25"
      >
        <source
          src="https://assets.mixkit.co/videos/preview/mixkit-students-walking-in-a-university-campus-4519-large.mp4"
          type="video/mp4"
        />
      </video>
      <div className="absolute inset-0 bg-gradient-to-br from-primary/95 via-primary/85 to-teal-900/75" />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1 text-xs font-medium text-teal-200">
            <Globe2 className="h-3.5 w-3.5" />
            Edufacts Consulting • Global University Discovery
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
            {headline}
          </h1>
          <p className="text-base text-slate-200 sm:text-lg leading-relaxed max-w-2xl">
            {subheadline}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" variant="accent">
              <Link to="/universities">
                <Search className="h-4 w-4" />
                {primaryCta}
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
            >
              {secondaryCta}
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button asChild size="lg" variant="ghost" className="text-teal-200 hover:bg-white/10 hover:text-white">
              <Link to="/ai-search">
                <Sparkles className="h-4 w-4" />
                Try AI Deep Search
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
