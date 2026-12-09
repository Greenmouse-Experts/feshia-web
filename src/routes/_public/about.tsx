import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Clock,
  Compass,
  ExternalLink,
  Eye,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Target,
} from 'lucide-react'
import { useCmsSection, usePublicCmsSections } from '@/api/publicApi'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { ErrorState } from '@/components/layout/ErrorState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useUiStore } from '@/store/uiStore'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_public/about')({
  component: AboutPage,
})

const SECTION_CONFIG = [
  { key: 'our_story', legacyKey: 'ourStory', defaultTitle: 'Our Story', icon: Compass },
  { key: 'what_we_do', legacyKey: 'whatWeDo', defaultTitle: 'What We Do', icon: HeartHandshake },
  { key: 'our_mission', legacyKey: 'ourMission', defaultTitle: 'Our Mission', icon: Target },
  { key: 'our_vision', legacyKey: 'ourVision', defaultTitle: 'Our Vision', icon: Eye },
] as const

const OFFICE_LOCATIONS = [
  {
    id: 'lagos',
    label: 'Lagos, Nigeria',
    title: 'Nigeria Head Office',
    address: '7 Ikorodu Road, Maryland, Lagos, Nigeria',
    phone: '+234 901 994 7067',
    hours: 'Monday – Friday, 9:00 AM – 5:00 PM WAT',
    query: '7 Ikorodu Road, Maryland, Lagos, Nigeria',
    lat: 6.5718,
    lon: 3.3673,
    bbox: '3.3573,6.5648,3.3773,6.5788',
  },
  {
    id: 'melbourne',
    label: 'Melbourne, Australia',
    title: 'Australia Regional Office',
    address: 'Box 221, Flinders Lane, VIC 8009, Australia',
    phone: '+61 412 581 295',
    hours: 'Monday – Friday, 9:00 AM – 5:00 PM AEST',
    query: 'Flinders Lane, Melbourne VIC 3000, Australia',
    lat: -37.8172,
    lon: 144.9651,
    bbox: '144.9551,-37.8242,144.9751,-37.8102',
  },
] as const

function AboutPage() {
  const [activeOfficeId, setActiveOfficeId] = useState<'lagos' | 'melbourne'>('lagos')
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  const sectionsQuery = usePublicCmsSections()
  const heroQuery = useCmsSection('hero')

  const sectionMap = new Map((sectionsQuery.data ?? []).map((s) => [s.sectionKey, s]))

  const aboutUsSection = sectionMap.get('about_us')
  const contactSection = sectionMap.get('contact_info')
  const heroSection = heroQuery.data ?? sectionMap.get('home_hero')

  const bannerTitle =
    aboutUsSection?.content?.title?.trim() || 'About FESHIA'
  const bannerDescription =
    aboutUsSection?.content?.summary?.trim() ||
    heroSection?.content?.subheadline?.trim() ||
    'Unifying global university discovery, AI-assisted research, and dedicated human admission advisory.'

  const blocks = SECTION_CONFIG.map((cfg) => {
    const sec = sectionMap.get(cfg.key)
    const title = sec?.content?.title?.trim() || sec?.title?.trim() || cfg.defaultTitle
    const body =
      sec?.content?.body?.trim() ||
      sec?.content?.[cfg.legacyKey]?.trim() ||
      aboutUsSection?.content?.[cfg.legacyKey]?.trim() ||
      (cfg.key === 'our_mission' ? aboutUsSection?.content?.mission?.trim() : '') ||
      ''
    return {
      key: cfg.key,
      title,
      body,
      icon: cfg.icon,
    }
  })

  const hasAnyContent = blocks.some((b) => Boolean(b.body))
  const showError = !sectionsQuery.isLoading && !hasAnyContent && sectionsQuery.isError

  const activeOffice =
    OFFICE_LOCATIONS.find((o) => o.id === activeOfficeId) ?? OFFICE_LOCATIONS[0]
  const mapQuery = encodeURIComponent(activeOffice.query)
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${activeOffice.bbox}&layer=mapnik&marker=${activeOffice.lat},${activeOffice.lon}`
  const mapExternalUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`

  const contactEmail = contactSection?.content?.email?.trim() || 'admissions@feshia.com'
  const contactPhone =
    activeOffice.id === 'lagos'
      ? contactSection?.content?.phone?.trim() || activeOffice.phone
      : activeOffice.phone
  const officeHours =
    activeOffice.id === 'lagos'
      ? contactSection?.content?.officeHours?.trim() || activeOffice.hours
      : activeOffice.hours

  return (
    <>
      <PublicPageBanner
        eyebrow="Our Platform"
        title={bannerTitle}
        description={bannerDescription}
        breadcrumbLabel="About Us"
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        {sectionsQuery.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} className="animate-pulse">
                <CardHeader className="space-y-2">
                  <div className="h-5 w-40 rounded bg-muted" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="h-3.5 w-full rounded bg-muted" />
                  <div className="h-3.5 w-5/6 rounded bg-muted" />
                  <div className="h-3.5 w-2/3 rounded bg-muted" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : showError ? (
          <ErrorState
            title="Unable to load About Us content"
            error={sectionsQuery.error}
            onRetry={() => {
              sectionsQuery.refetch()
              heroQuery.refetch()
            }}
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {blocks.map((b) => {
              const Icon = b.icon
              return (
                <Card key={b.key} className="transition-all hover:border-[#ED268F]/40">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-accent" />
                      {b.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {b.body || 'Details coming soon.'}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* Offices & Interactive Map */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Our Offices & Location Map
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Visit our advisory hubs or schedule an online consultation from anywhere.
              </p>
            </div>
            <div className="inline-flex w-fit rounded-full border border-border bg-card p-1">
              {OFFICE_LOCATIONS.map((office) => (
                <button
                  key={office.id}
                  type="button"
                  onClick={() => setActiveOfficeId(office.id)}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    activeOfficeId === office.id
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {office.label}
                </button>
              ))}
            </div>
          </div>

          <Card className="overflow-hidden">
            <div className="grid lg:grid-cols-5">
              <div className="flex flex-col justify-between gap-6 border-b border-border p-6 lg:col-span-2 lg:border-r lg:border-b-0">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                      {activeOffice.title}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-foreground">
                      {activeOffice.label}
                    </h3>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span className="text-muted-foreground">{activeOffice.address}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-accent" />
                      <span className="text-muted-foreground">{contactPhone}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-accent" />
                      <span className="text-muted-foreground">{contactEmail}</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span className="text-muted-foreground">{officeHours}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
                  >
                    Book Consultation
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a href={mapExternalUrl} target="_blank" rel="noreferrer">
                      Open in Maps
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
              </div>

              <div className="relative min-h-[300px] bg-muted lg:col-span-3 lg:min-h-[360px]">
                <iframe
                  key={activeOffice.id}
                  title={`FESHIA ${activeOffice.label} Map`}
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full min-h-[300px] border-0 lg:min-h-[360px]"
                  allowFullScreen
                />
              </div>
            </div>
          </Card>
        </section>
      </div>
    </>
  )
}
