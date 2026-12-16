import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Calendar, ExternalLink, MapPin, Video } from "lucide-react";
import { z } from "zod";
import { usePublicEventsPage } from "@/api/publicApi";
import { Pagination } from "@/components/data-display/Pagination";
import { PublicPageBanner } from "@/components/layout/PublicPageBanner";
import { PageLoader } from "@/components/layout/PageLoader";
import { EmptyState } from "@/components/layout/EmptyState";
import { ErrorState } from "@/components/layout/ErrorState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { stripRichText } from "@/lib/richText";
import { formatDateTime, toExternalUrl } from "@/lib/utils";

const searchSchema = z.object({
  timeframe: z.enum(["upcoming", "past"]).optional().catch("upcoming"),
  page: z.coerce.number().int().min(1).optional().catch(1),
});

export const Route = createFileRoute("/_public/events/")({
  validateSearch: (search) => searchSchema.parse(search),
  component: EventsPage,
});

function EventsPage() {
  const { timeframe = "upcoming", page = 1 } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data, isLoading, isError, error, refetch } = usePublicEventsPage({
    timeframe,
    page,
    limit: 12,
  });

  if (isLoading) return <PageLoader label="Loading events..." />;

  const events = data?.items ?? [];

  const renderList = (emptyMsg: string) => {
    if (events.length === 0) {
      return <EmptyState title="No events" description={emptyMsg} />;
    }
    return (
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => {
            const eventLink = toExternalUrl(evt.locationOrLink);
            return (
              <Card
                key={evt.id}
                className="overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] bg-slate-200 overflow-hidden">
                    <img
                      src={evt.imageUrl}
                      alt={evt.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <CardContent className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={evt.isVirtual ? "info" : "secondary"}>
                        {evt.isVirtual
                          ? "Virtual Webinar"
                          : "In-Person / Hybrid"}
                      </Badge>
                    </div>
                    <h3 className="font-bold text-foreground">{evt.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {stripRichText(evt.description)}
                    </p>
                    <div className="space-y-1 pt-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-accent" />
                        {formatDateTime(evt.eventDate)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        {evt.isVirtual ? (
                          <Video className="h-3.5 w-3.5 shrink-0 text-accent" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
                        )}
                        {eventLink ? (
                          <a
                            href={eventLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1 font-medium text-accent underline underline-offset-2 hover:opacity-85"
                          >
                            <span className="truncate">
                              {evt.locationOrLink}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="truncate">{evt.locationOrLink}</span>
                        )}
                      </p>
                    </div>
                  </CardContent>
                </div>
                <div className="px-5 pb-5">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    <Link to="/events/$id" params={{ id: evt.id }}>
                      View Event Details
                    </Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
        <Pagination meta={data?.meta} />
      </div>
    );
  };

  return (
    <>
      <PublicPageBanner
        eyebrow="Live Sessions & Fairs"
        title="Events & Admission Fairs"
        description="Join upcoming FESHIA webinars, institution clinics, and pre-departure briefings."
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
          <Tabs
            value={timeframe}
            onValueChange={(next) =>
              navigate({
                search: {
                  timeframe: next as "upcoming" | "past",
                  page: 1,
                },
              })
            }
          >
            <TabsList>
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
            </TabsList>
            <TabsContent value="upcoming">
              {renderList("Check back soon for upcoming webinars and fairs.")}
            </TabsContent>
            <TabsContent value="past">
              {renderList("No past events recorded yet.")}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </>
  );
}
