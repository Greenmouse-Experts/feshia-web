import { createFileRoute } from '@tanstack/react-router'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useCmsSection } from '@/api/publicApi'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/store/uiStore'

export const Route = createFileRoute('/_public/contact')({
  component: ContactPage,
})

function ContactPage() {
  const { data: section } = useCmsSection('contact_info')
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  const info = section?.content ?? {
    email: 'admissions@feshia.com',
    phone: '+234 800 338 3228',
    officeAddress: 'Plot 14 Adeola Odeku Street, Victoria Island, Lagos, Nigeria',
    officeHours: 'Monday – Friday, 9:00 AM – 5:00 PM WAT',
  }

  return (
    <>
      <PublicPageBanner
        eyebrow="Get In Touch"
        title="Contact Us"
        description="Reach Edufacts Consulting for general enquiries, partnerships, or student support."
        breadcrumbLabel="Contact Us"
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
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
                <p className="text-muted-foreground">{info.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-accent" />
              <div>
                <p className="font-medium">Phone</p>
                <p className="text-muted-foreground">{info.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-accent" />
              <div>
                <p className="font-medium">Office Address</p>
                <p className="text-muted-foreground">{info.officeAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 text-accent" />
              <div>
                <p className="font-medium">Office Hours</p>
                <p className="text-muted-foreground">{info.officeHours}</p>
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
