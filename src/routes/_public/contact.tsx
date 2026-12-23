import { createFileRoute } from '@tanstack/react-router'
import {
  ArrowUpRight,
  Clock,
  Globe,
  Mail,
  MessageSquareText,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useCmsSection } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/store/uiStore'

export const Route = createFileRoute('/_public/contact')({
  component: ContactPage,
})

const REGIONAL_OFFICE_EMAILS = [
  { region: 'United Kingdom', email: 'ukoffice@feshia.com' },
  { region: 'Canada', email: 'canadaoffice@feshia.com' },
  { region: 'Europe', email: 'europeoffice@feshia.com' },
  { region: 'United States', email: 'usaoffice@feshia.com' },
  { region: 'Asia', email: 'asiaoffice@feshia.com' },
  { region: 'Africa', email: 'africaoffice@feshia.com' },
  { region: 'Australia', email: 'australiaoffice@feshia.com' },
] as const

function toTelHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

function ContactPage() {
  const { data: contactSection, isLoading, isError, error, refetch } =
    useCmsSection('contact_info')
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  const info = contactSection?.content
  const emailValue = info?.email?.trim()
  const phoneValue = info?.phone?.trim()
  const officeHoursValue = info?.officeHours?.trim()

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
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-background to-pink-50/30 dark:from-background dark:via-background dark:to-secondary/20">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-[#ED268F]/10 blur-3xl" />
        <div className="pointer-events-none absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-[#ED268F]/8 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-10">
          {isLoading ? (
            <PageLoader label="Loading contact information..." />
          ) : isError || !info ? (
            <ErrorState
              title="Unable to load contact information"
              error={error}
              onRetry={() => refetch()}
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7 border-border/80 bg-card/95 shadow-sm backdrop-blur-sm">
                <CardHeader className="pb-4">
                  <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#ED268F]/25 bg-[#ED268F]/8 px-2.5 py-0.5 text-xs font-semibold text-[#ED268F]">
                    Direct Channels
                  </div>
                  <CardTitle className="text-xl sm:text-2xl">
                    Official Contact Information
                  </CardTitle>
                  <CardDescription>
                    Connect directly with our headquarters during business hours.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3.5 text-sm">
                  {emailValue ? (
                    <a
                      href={`mailto:${emailValue}`}
                      className="group flex items-start gap-4 rounded-xl border border-border/70 bg-secondary/25 p-4 transition-all hover:border-[#ED268F]/40 hover:bg-card hover:shadow-sm"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ED268F]/10 text-[#ED268F] transition-colors group-hover:bg-[#ED268F] group-hover:text-white">
                        <Mail className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Email
                        </p>
                        <p className="mt-0.5 break-all text-base font-semibold text-foreground transition-colors group-hover:text-[#ED268F]">
                          {emailValue}
                        </p>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ED268F]" />
                    </a>
                  ) : (
                    <div className="flex items-start gap-4 rounded-xl border border-border/70 bg-secondary/25 p-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ED268F]/10 text-[#ED268F]">
                        <Mail className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Email
                        </p>
                        <p className="mt-0.5 text-base font-medium text-muted-foreground">
                          Unavailable
                        </p>
                      </div>
                    </div>
                  )}

                  {phoneValue ? (
                    <a
                      href={toTelHref(phoneValue)}
                      className="group flex items-start gap-4 rounded-xl border border-border/70 bg-secondary/25 p-4 transition-all hover:border-[#ED268F]/40 hover:bg-card hover:shadow-sm"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white dark:text-indigo-400">
                        <Phone className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Phone
                        </p>
                        <p className="mt-0.5 text-base font-semibold text-foreground transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                          {phoneValue}
                        </p>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
                    </a>
                  ) : (
                    <div className="flex items-start gap-4 rounded-xl border border-border/70 bg-secondary/25 p-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                        <Phone className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Phone
                        </p>
                        <p className="mt-0.5 text-base font-medium text-muted-foreground">
                          Unavailable
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-4 rounded-xl border border-border/70 bg-secondary/25 p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ED268F]/10 text-[#ED268F]">
                      <Clock className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Office Hours
                      </p>
                      <p className="mt-0.5 text-base font-semibold text-foreground">
                        {officeHoursValue || 'Unavailable'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden border-[#141419] bg-gradient-to-br from-[#141419] via-[#1b1824] to-[#261626] text-white shadow-lg lg:col-span-5 flex flex-col justify-between">
                <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#ED268F]/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-indigo-500/20 blur-3xl" />

                <CardHeader className="relative pb-4">
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl border border-[#ED268F]/35 bg-[#ED268F]/15 text-pink-200">
                    <MessageSquareText className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-xl sm:text-2xl text-white">
                    Send a General Enquiry
                  </CardTitle>
                  <CardDescription className="text-zinc-300 leading-relaxed">
                    Submit your question and receive an instant reference number. Our team routes
                    your request directly to the Customer Representative queue.
                  </CardDescription>
                </CardHeader>

                <CardContent className="relative space-y-5">
                  <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-zinc-200 backdrop-blur-sm">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="h-4 w-4 shrink-0 text-[#ED268F]" />
                      <span>Instant reference number generated on submission</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#ED268F]" />
                      <span>Routed directly to the Customer Representative queue</span>
                    </div>
                  </div>

                  <Button
                    variant="accent"
                    size="lg"
                    className="w-full font-semibold shadow-md shadow-[#ED268F]/25"
                    onClick={() => openEnquiryModal({ source: 'CONTACT_US' })}
                  >
                    Open Enquiry Form
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          <Card className="border-border/80 bg-card/95 shadow-sm backdrop-blur-sm transition-all hover:border-[#ED268F]/35">
            <CardHeader className="pb-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ED268F]/10 text-[#ED268F]">
                    <Globe className="h-5 w-5" />
                  </span>
                  <div>
                    <CardTitle className="text-xl sm:text-2xl">
                      Global Office Contacts
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Reach the regional FESHIA team closest to your location.
                    </CardDescription>
                  </div>
                </div>
                <span className="inline-flex w-fit items-center rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                  {REGIONAL_OFFICE_EMAILS.length} Regional Offices
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {REGIONAL_OFFICE_EMAILS.map((office) => (
                  <a
                    key={office.email}
                    href={`mailto:${office.email}`}
                    className="group flex items-start gap-3 rounded-xl border border-border/80 bg-secondary/25 p-4 transition-all hover:-translate-y-0.5 hover:border-[#ED268F]/45 hover:bg-card hover:shadow-sm"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ED268F]/10 text-[#ED268F] transition-colors group-hover:bg-[#ED268F] group-hover:text-white">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-sm font-semibold text-foreground">{office.region}</p>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-70 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ED268F] group-hover:opacity-100" />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                        {office.email}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </>
  )
}
