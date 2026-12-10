import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, Calendar, ExternalLink, MapPin, Video } from 'lucide-react'
import { usePublicEvent } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RichTextContent } from '@/components/data-display/RichTextContent'
import { formatDateTime, toExternalUrl } from '@/lib/utils'
import { useUiStore } from '@/store/uiStore'

export const Route = createFileRoute('/_public/events/$id')({
  component: EventDetailPage,
})

function EventDetailPage() {
  const { id } = Route.useParams()
  const { data: evt, isLoading, isError, error, refetch } = usePublicEvent(id)
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  if (isLoading) return <PageLoader label="Loading event details..." />
  if (isError || !evt) {
    return (
      <>
        <div className="h-20 bg-[#141419]" />
        <div className="mx-auto max-w-4xl px-4 py-16">
          <ErrorState
            title="Unable to load event"
            error={error}
            onRetry={() => refetch()}
            backTo="/events"
            backLabel="Back to Events"
          />
        </div>
      </>
    )
  }

  const galleryImages = Array.from(
    new Set((evt.images ?? []).map((url) => url.trim()).filter(Boolean)),
  ).filter((url) => url !== evt.imageUrl)
  const eventLink = toExternalUrl(evt.locationOrLink)

  return (
    <>
      <div className="h-20 bg-[#141419]" />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <Card className="overflow-hidden">
        <div className="h-64 bg-slate-200">
          <img src={evt.imageUrl} alt={evt.title} className="h-full w-full object-cover" />
        </div>
        <CardContent className="p-6 sm:p-8 space-y-5">
          <Badge variant={evt.isVirtual ? 'info' : 'secondary'}>
            {evt.isVirtual ? 'Virtual Webinar' : 'In-Person / Hybrid'}
          </Badge>
          <h1 className="text-2xl font-bold sm:text-3xl">{evt.title}</h1>
          <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-accent" />
              {formatDateTime(evt.eventDate)}
            </span>
            <span className="flex items-center gap-2">
              {evt.isVirtual ? (
                <Video className="h-4 w-4 shrink-0 text-accent" />
              ) : (
                <MapPin className="h-4 w-4 shrink-0 text-accent" />
              )}
              {eventLink ? (
                <a
                  href={eventLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-accent underline underline-offset-2 hover:opacity-85 break-all"
                >
                  <span>{evt.locationOrLink}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              ) : (
                <span>{evt.locationOrLink}</span>
              )}
            </span>
          </div>
          <RichTextContent
            content={evt.description}
            className="text-sm leading-relaxed text-foreground"
          />
          {galleryImages.length > 0 && (
            <section
              aria-labelledby="event-gallery-heading"
              className="space-y-3 border-t border-border pt-4"
            >
              <h2 id="event-gallery-heading" className="text-base font-semibold tracking-tight">
                Event Gallery
              </h2>
              <div
                className={
                  galleryImages.length <= 2
                    ? 'grid grid-cols-1 gap-4 sm:grid-cols-2'
                    : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
                }
              >
                {galleryImages.map((imgUrl, idx) => (
                  <a
                    key={imgUrl}
                    href={imgUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${evt.title} gallery image ${idx + 1} in new tab`}
                    className="group block aspect-[16/10] overflow-hidden rounded-xl border border-border bg-slate-200"
                  >
                    <img
                      src={imgUrl}
                      alt={`${evt.title} gallery image ${idx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}
          <div className="pt-2">
            <Button
              variant="accent"
              onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
            >
              Register Interest / Talk to a Consultant
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>
    </>
  )
}
