import { Link, createFileRoute } from '@tanstack/react-router'
import { Calendar, MapPin, Video } from 'lucide-react'
import { usePublicEvents } from '@/api/publicApi'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/_public/events/')({
  component: EventsPage,
})

function EventsPage() {
  const { data: events, isLoading, isError, error, refetch } = usePublicEvents()

  if (isLoading) return <PageLoader label="Loading events..." />

  const now = Date.now()
  const upcoming = (events ?? []).filter((e) => new Date(e.eventDate).getTime() >= now)
  const past = (events ?? []).filter((e) => new Date(e.eventDate).getTime() < now)

  const renderList = (list: typeof upcoming, emptyMsg: string) => {
    if (list.length === 0) {
      return <EmptyState title="No events" description={emptyMsg} />
    }
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {list.map((evt) => (
          <Card key={evt.id} className="overflow-hidden flex flex-col justify-between">
            <div>
              <div className="aspect-[16/9] bg-slate-200 overflow-hidden">
                <img src={evt.imageUrl} alt={evt.title} className="h-full w-full object-cover" />
              </div>
              <CardContent className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={evt.isVirtual ? 'info' : 'secondary'}>
                    {evt.isVirtual ? 'Virtual Webinar' : 'In-Person / Hybrid'}
                  </Badge>
                </div>
                <h3 className="font-bold text-foreground">{evt.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2">{evt.description}</p>
                <div className="space-y-1 pt-1 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-accent" />
                    {formatDateTime(evt.eventDate)}
                  </p>
                  <p className="flex items-center gap-1.5">
                    {evt.isVirtual ? (
                      <Video className="h-3.5 w-3.5 text-accent" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 text-accent" />
                    )}
                    <span className="truncate">{evt.locationOrLink}</span>
                  </p>
                </div>
              </CardContent>
            </div>
            <div className="px-5 pb-5">
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link to="/events/$id" params={{ id: evt.id }}>
                  View Event Details
                </Link>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <>
      <PublicPageBanner
        eyebrow="Live Sessions & Fairs"
        title="Events & Admission Fairs"
        description="Join upcoming FESHIA webinars, university clinics, and pre-departure briefings."
        breadcrumbLabel="Events"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {isError ? (
          <ErrorState
            title="Unable to load events"
            error={error}
            onRetry={() => refetch()}
          />
        ) : (
          <Tabs defaultValue="upcoming">
            <TabsList>
              <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
              <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="upcoming">
              {renderList(upcoming, 'Check back soon for upcoming webinars and fairs.')}
            </TabsContent>
            <TabsContent value="past">
              {renderList(past, 'No past events recorded yet.')}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </>
  )
}
