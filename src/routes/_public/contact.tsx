import { createFileRoute } from '@tanstack/react-router'
import { Clock, Mail, Phone } from 'lucide-react'
import { useCmsSection } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

function ContactPage() {
  const { data: contactSection, isLoading, isError, error, refetch } =
    useCmsSection('contact_info')
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  const info = contactSection?.content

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
        ) : isError || !info ? (
          <ErrorState
            title="Unable to load contact information"
            error={error}
            onRetry={() => refetch()}
          />
        ) : (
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
                    <p className="text-muted-foreground">{info.email || 'Unavailable'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 text-accent" />
                  <div>
                    <p className="font-medium">Phone</p>
                    <p className="text-muted-foreground">{info.phone || 'Unavailable'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 text-accent" />
                  <div>
                    <p className="font-medium">Office Hours</p>
                    <p className="text-muted-foreground">{info.officeHours || 'Unavailable'}</p>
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
        )}

        <Card className="transition-all hover:border-[#ED268F]/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-accent" />
              Global Office Contacts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {REGIONAL_OFFICE_EMAILS.map((office) => (
                <a
                  key={office.email}
                  href={`mailto:${office.email}`}
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/30 p-3 transition-colors hover:border-[#ED268F]/40 hover:bg-secondary/60"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">{office.region}</p>
                    <p className="truncate text-xs text-muted-foreground">{office.email}</p>
                  </div>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
