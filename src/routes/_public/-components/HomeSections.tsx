import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  Calendar,
  Compass,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { BlogPost, EventItem, StudyDestination, University } from '@/api/types'
import { formatDate } from '@/lib/utils'
import { useUiStore } from '@/store/uiStore'

export function HowItWorksSection() {
  const steps = [
    {
      step: '01',
      title: 'Discover Universities & Destinations',
      desc: 'Search cached institutional records from Hipo, Univs, DEQAR, and Edlink or run AI Deep Search.',
      icon: Compass,
    },
    {
      step: '02',
      title: 'Submit an Enquiry Without Registering',
      desc: 'Click Know More on any university to attach your interest and receive a unique reference number.',
      icon: BookOpenCheck,
    },
    {
      step: '03',
      title: 'Receive Advisor Guidance & Invite Link',
      desc: 'A Customer Representative emails you a personalized registration link that links your account to your enquiry.',
      icon: UserCheck,
    },
    {
      step: '04',
      title: 'Track Progress & Book Appointments',
      desc: 'Follow up in your Student Dashboard, book 1-on-1 consultations, and work with Application Officers.',
      icon: ShieldCheck,
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <Badge variant="accent">How FESHIA Works</Badge>
        <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
          From Discovery to Admission Support
        </h2>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => {
          const Icon = s.icon
          return (
            <Card key={s.step} className="relative overflow-hidden">
              <CardHeader>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-2xl font-extrabold text-slate-200">{s.step}</span>
                </div>
                <CardTitle>{s.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </section>
  )
}

export function FeaturedUniversitiesSection({ universities }: { universities: University[] }) {
  return (
    <section className="border-y border-border bg-card py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="secondary">Featured Institutions</Badge>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Explore Top Global Universities
            </h2>
          </div>
          <Button asChild variant="outline">
            <Link to="/universities">
              View All Universities
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {universities.slice(0, 6).map((uni) => (
            <Card key={uni.id} className="flex flex-col justify-between transition-shadow hover:shadow-md">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <Badge variant="outline">{uni.country}</Badge>
                </div>
                <CardTitle className="mt-3">{uni.name}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {uni.stateProvince ?? 'Location unavailable'} • Source: {uni.sources[0]?.provider ?? 'Directory'}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {uni.overview ?? 'Institutional overview unavailable.'}
                </p>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {uni.programmes.length} programme{uni.programmes.length === 1 ? '' : 's'} listed
                  </span>
                  <Button asChild size="sm" variant="accent">
                    <Link to="/universities/$id" params={{ id: uni.id }}>
                      View Details
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

export function StudyDestinationsSection({ destinations }: { destinations: StudyDestination[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="accent">Study Destinations</Badge>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Where Will You Study Next?
          </h2>
        </div>
        <Button asChild variant="outline">
          <Link to="/destinations">
            Explore All Destinations
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.map((dest) => (
          <Link
            key={dest.id}
            to="/destinations/$slug"
            params={{ slug: dest.slug }}
            className="group overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-all hover:shadow-md"
          >
            <div className="aspect-[16/9] overflow-hidden bg-slate-200">
              <img
                src={dest.imageUrl}
                alt={dest.country}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <h3 className="text-lg font-bold text-foreground group-hover:text-accent">
                {dest.country}
              </h3>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                {dest.tagline}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function LatestUpdatesSection({
  blogs,
  events,
}: {
  blogs: BlogPost[]
  events: EventItem[]
}) {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  return (
    <section className="border-t border-border bg-card py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Latest Articles & Student Stories</h2>
              <Link to="/blogs" className="text-sm font-medium text-accent hover:underline">
                All Blogs →
              </Link>
            </div>
            <div className="space-y-4">
              {blogs.slice(0, 2).map((b) => (
                <Link
                  key={b.id}
                  to="/blogs/$slug"
                  params={{ slug: b.slug }}
                  className="block rounded-xl border border-border p-4 transition-colors hover:bg-secondary/50"
                >
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{b.category}</Badge>
                    <span>•</span>
                    <span>{formatDate(b.publishedAt)}</span>
                  </div>
                  <h3 className="mt-2 font-semibold text-foreground">{b.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{b.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Upcoming Events & Webinars</h2>
              <Link to="/events" className="text-sm font-medium text-accent hover:underline">
                All Events →
              </Link>
            </div>
            <div className="space-y-4">
              {events.slice(0, 2).map((e) => (
                <Link
                  key={e.id}
                  to="/events/$id"
                  params={{ id: e.id }}
                  className="block rounded-xl border border-border p-4 transition-colors hover:bg-secondary/50"
                >
                  <div className="flex items-center gap-2 text-xs text-accent font-medium">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{formatDate(e.eventDate)}</span>
                  </div>
                  <h3 className="mt-2 font-semibold text-foreground">{e.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 rounded-2xl bg-primary px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Ready to Start Your International Admission Journey?
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-300">
            Speak with an Edufacts Consulting advisor today. Get personalized university shortlists, document checklists, and visa guidance.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              size="lg"
              variant="accent"
              onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
            >
              Talk to a Consultant
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
              <Link to="/faqs">Read FAQs</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
