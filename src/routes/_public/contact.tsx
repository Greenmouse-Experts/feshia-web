import { createFileRoute } from '@tanstack/react-router'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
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

function ContactPage() {
  const { data: section, isLoading, isError, error, refetch } = useCmsSection('contact_info')
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  const info = section?.content

  return (
    <>
      <PublicPageBanner
        eyebrow="Get In Touch"
        title="Contact Us"
        description="Reach FESHIA for general enquiries, partnerships, or student support."
        breadcrumbLabel="Contact Us"
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="grid gap-6 md:grid-cols-2">
          {isLoading ? (
            <PageLoader label="Loading contact information..." />
          ) : isError || !info ? (
            <ErrorState
              title="Unable to load contact information"
              error={error}
              onRetry={() => refetch()}
            />
          ) : (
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
                  <MapPin className="mt-0.5 h-4 w-4 text-accent" />
                  <div>
                    <p className="font-medium">Office Address</p>
                    <p className="text-muted-foreground">{info.officeAddress || 'Unavailable'}</p>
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
          )}

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle>Send a General Enquiry</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Submit your question and receive an instant reference number. Our team routes your request directly to the Customer Representative queue.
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
      </div>
    </>
  )
}
