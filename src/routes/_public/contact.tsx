import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react'
import { useCmsSection, usePublicCmsSections } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/store/uiStore'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_public/contact')({
  component: ContactPage,
})

interface OfficeLocation {
  id: string
  label: string
  title: string
  address: string
  phone: string
  email: string
  hours: string
  mapEmbedUrl: string
  mapExternalUrl: string
}

function buildOsmEmbedUrl(lat: number, lon: number): string {
  const lonDelta = 0.01
  const latDelta = 0.007
  const bbox = `${(lon - lonDelta).toFixed(4)},${(lat - latDelta).toFixed(4)},${(lon + lonDelta).toFixed(4)},${(lat + latDelta).toFixed(4)}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`
}

function resolveCoordinates(
  address: string,
  latRaw?: string,
  lonRaw?: string,
): { lat: number; lon: number } {
  const parsedLat = latRaw ? Number.parseFloat(latRaw) : Number.NaN
  const parsedLon = lonRaw ? Number.parseFloat(lonRaw) : Number.NaN
  if (Number.isFinite(parsedLat) && Number.isFinite(parsedLon)) {
    return { lat: parsedLat, lon: parsedLon }
  }
  const lower = address.toLowerCase()
  if (lower.includes('melbourne') || lower.includes('australia')) {
    return { lat: -37.8172, lon: 144.9651 }
  }
  if (lower.includes('london') || lower.includes('uk') || lower.includes('united kingdom')) {
    return { lat: 51.5074, lon: -0.1278 }
  }
  if (lower.includes('abuja')) {
    return { lat: 9.0765, lon: 7.3986 }
  }
  return { lat: 6.5718, lon: 3.3673 }
}

function buildOfficeFromCms(
  id: string,
  content: Record<string, string>,
  fallbackTitle: string,
  prefix?: 'regional',
): OfficeLocation | null {
  const getField = (key: string, prefixedKey: string) =>
    (prefix ? content[prefixedKey] : content[key])?.trim() || ''

  const address = prefix
    ? content.regionalOfficeAddress?.trim() || content.regionalAddress?.trim() || ''
    : content.officeAddress?.trim() || content.address?.trim() || ''

  if (!address && prefix) return null

  const email =
    (prefix ? content.regionalEmail?.trim() : '') || content.email?.trim() || 'Unavailable'
  const phone = getField('phone', 'regionalPhone') || 'Unavailable'
  const hours = getField('officeHours', 'regionalOfficeHours') || 'Unavailable'
  const title = getField('officeTitle', 'regionalOfficeTitle') || fallbackTitle
  const label =
    getField('officeLabel', 'regionalOfficeLabel') ||
    address.split('—')[0]?.trim() ||
    fallbackTitle

  const explicitEmbed = getField('mapEmbedUrl', 'regionalMapEmbedUrl')
  const coords = resolveCoordinates(
    address,
    getField('lat', 'regionalLat') || getField('latitude', 'regionalLatitude'),
    getField('lon', 'regionalLon') || getField('longitude', 'regionalLongitude'),
  )

  return {
    id,
    label,
    title,
    address: address || 'Unavailable',
    phone,
    email,
    hours,
    mapEmbedUrl: explicitEmbed || buildOsmEmbedUrl(coords.lat, coords.lon),
    mapExternalUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || label)}`,
  }
}

function ContactPage() {
  const contactQuery = useCmsSection('contact_info')
  const sectionsQuery = usePublicCmsSections()
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)
  const [selectedOfficeId, setSelectedOfficeId] = useState<string>('primary')

  const sectionMap = new Map((sectionsQuery.data ?? []).map((s) => [s.sectionKey, s]))
  const contactSection = contactQuery.data ?? sectionMap.get('contact_info')
  const info = contactSection?.content

  const regionalSection = sectionMap.get('regional_office')

  const offices: OfficeLocation[] = []
  if (info) {
    const primary = buildOfficeFromCms('primary', info, 'Head Office')
    if (primary) offices.push(primary)

    const inlineRegional = buildOfficeFromCms('regional', info, 'Regional Office', 'regional')
    if (inlineRegional) {
      offices.push(inlineRegional)
    }
  }
  if (regionalSection?.content) {
    const separateRegional = buildOfficeFromCms(
      'regional_section',
      {
        ...regionalSection.content,
        email: regionalSection.content.email || info?.email || '',
      },
      'Regional Office',
    )
    if (separateRegional) {
      offices.push(separateRegional)
    }
  }

  const activeOffice =
    offices.find((office) => office.id === selectedOfficeId) ?? offices[0] ?? null

  const isLoading = contactQuery.isLoading && !info
  const isError = (contactQuery.isError || !info) && !isLoading

  return (
    <>
      <PublicPageBanner
        eyebrow="Get In Touch"
        title={info?.bannerTitle?.trim() || contactSection?.title?.trim() || 'Contact Us'}
        description={
          info?.bannerDescription?.trim() ||
          'Reach FESHIA for general enquiries, partnerships, or student support.'
        }
        breadcrumbLabel="Contact Us"
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {isLoading ? (
          <PageLoader label="Loading contact information..." />
        ) : isError ? (
          <ErrorState
            title="Unable to load contact information"
            error={contactQuery.error}
            onRetry={() => {
              contactQuery.refetch()
              sectionsQuery.refetch()
            }}
          />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Official Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 text-accent" />
                    <div>
                      <p className="font-medium">Email</p>
                      <p className="text-muted-foreground">{info?.email || 'Unavailable'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 text-accent" />
                    <div>
                      <p className="font-medium">Phone</p>
                      <p className="text-muted-foreground">{info?.phone || 'Unavailable'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-accent" />
                    <div>
                      <p className="font-medium">Office Address</p>
                      <p className="text-muted-foreground">
                        {info?.officeAddress || 'Unavailable'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 text-accent" />
                    <div>
                      <p className="font-medium">Office Hours</p>
                      <p className="text-muted-foreground">
                        {info?.officeHours || 'Unavailable'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="flex flex-col justify-between">
                <CardHeader>
                  <CardTitle>Send a General Enquiry</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Submit your question and receive an instant reference number. Our team routes
                    your request directly to the Customer Representative queue.
                  </p>
                  <Button
                    variant="accent"
                    className="w-full"
                    onClick={() => openEnquiryModal({ source: 'CONTACT_US' })}
                  >
                    Open Enquiry Form
                  </Button>
                </CardContent>
              </Card>
            </div>

            {activeOffice && (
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
                  {offices.length > 1 && (
                    <div className="inline-flex w-fit rounded-full border border-border bg-card p-1">
                      {offices.map((office) => (
                        <button
                          key={office.id}
                          type="button"
                          onClick={() => setSelectedOfficeId(office.id)}
                          className={cn(
                            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                            activeOffice.id === office.id
                              ? 'bg-accent text-accent-foreground'
                              : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {office.label}
                        </button>
                      ))}
                    </div>
                  )}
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
                            <span className="text-muted-foreground">{activeOffice.phone}</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <Mail className="h-4 w-4 shrink-0 text-accent" />
                            <span className="text-muted-foreground">{activeOffice.email}</span>
                          </div>
                          <div className="flex items-start gap-2.5">
                            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                            <span className="text-muted-foreground">{activeOffice.hours}</span>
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
                          <a href={activeOffice.mapExternalUrl} target="_blank" rel="noreferrer">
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
                        src={activeOffice.mapEmbedUrl}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="h-full w-full min-h-[300px] border-0 lg:min-h-[360px]"
                        allowFullScreen
                      />
                    </div>
                  </div>
                </Card>
              </section>
            )}
          </>
        )}
      </div>
    </>
  )
}
