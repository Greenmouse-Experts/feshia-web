import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  Calendar,
  Clapperboard,
  Code2,
  Compass,
  Globe,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Wrench,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/EmptyState";
import { ErrorState } from "@/components/layout/ErrorState";
import {
  useDestinations,
  useFeaturedUniversities,
  usePublicBlogs,
  usePublicEvents,
} from "@/api/publicApi";
import { stripRichText } from "@/lib/richText";
import { formatDate } from "@/lib/utils";
import { useUiStore } from "@/store/uiStore";
import { UniversityCard } from "./UniversityCard";

const PLATFORM_STATS = [
  { target: 1100, suffix: "+", format: "comma", label: "Institution Partners" },
  { target: 1, suffix: "M+", format: "plain", label: "Students Assisted" },
  {
    target: 200000,
    suffix: "+",
    format: "comma",
    label: "Institution Courses Offered",
  },
  { target: 12, suffix: "+", format: "plain", label: "Destinations Served" },
] as const;

function AnimatedStatValue({
  target,
  suffix,
  format,
  start,
}: {
  target: number;
  suffix: string;
  format: "comma" | "plain";
  start: boolean;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!start) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(target);
      return;
    }

    const duration = 1400;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [start, target]);

  const formatted =
    format === "comma" ? display.toLocaleString("en-US") : String(display);

  return (
    <span className="tabular-nums text-3xl font-extrabold tracking-tight text-accent sm:text-4xl lg:text-5xl">
      {formatted}
      {suffix}
    </span>
  );
}

export function PlatformStatsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || inView) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  return (
    <section
      ref={sectionRef}
      className="w-full border-b border-border bg-white py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-border">
          {PLATFORM_STATS.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center justify-center px-4 text-center"
            >
              <AnimatedStatValue
                target={stat.target}
                suffix={stat.suffix}
                format={stat.format}
                start={inView}
              />
              <span className="mt-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);

  const steps = [
    {
      step: "01",
      title: "Discover Universities & Courses",
      desc: "Browse cached records from Hipo, Univs, DEQAR & Edlink or ask our AI Deep Search.",
      icon: Compass,
      cardClass:
        "bg-gradient-to-br from-[#fff0f6] via-[#fce7f3] to-[#fbcfe8]/70 border-[#ED268F]/25",
      iconClass: "text-[#ED268F] group-hover:bg-[#ED268F] group-hover:text-white",
      numberClass: "text-[#ED268F]/35 group-hover:text-[#ED268F]/55",
    },
    {
      step: "02",
      title: "Submit an Enquiry Instantly",
      desc: "Click Know More on any institution to attach your interest and receive a unique reference number.",
      icon: BookOpenCheck,
      cardClass:
        "bg-gradient-to-br from-[#fdf4ff] via-[#fae8ff] to-[#f0abfc]/45 border-fuchsia-300/50",
      iconClass:
        "text-fuchsia-600 group-hover:bg-fuchsia-600 group-hover:text-white",
      numberClass: "text-fuchsia-500/35 group-hover:text-fuchsia-500/55",
    },
    {
      step: "03",
      title: "Receive Advisor Invite Link",
      desc: "Your Customer Rep emails a personalized registration link that links your account to your enquiry.",
      icon: UserCheck,
      cardClass:
        "bg-gradient-to-br from-[#eff6ff] via-[#eef2ff] to-[#c7d2fe]/60 border-indigo-300/50",
      iconClass:
        "text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white",
      numberClass: "text-indigo-500/35 group-hover:text-indigo-500/55",
    },
    {
      step: "04",
      title: "Track Progress & Admissions",
      desc: "Follow up in your Student Portal, book 1-on-1 consultations, and work with Application Officers.",
      icon: ShieldCheck,
      cardClass:
        "bg-gradient-to-br from-[#ecfdf5] via-[#f0fdfa] to-[#a7f3d0]/60 border-emerald-300/50",
      iconClass:
        "text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white",
      numberClass: "text-emerald-600/35 group-hover:text-emerald-600/55",
    },
  ];

  return (
    <section className="border-b border-border bg-background py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="secondary">How FESHIA Works</Badge>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
              From Discovery to Global Admission
            </h2>
          </div>
          <Button
            variant="outline"
            className="w-fit rounded-full border-foreground/20 bg-white hover:border-[#ED268F] hover:bg-[#ED268F] hover:text-white"
            onClick={() => openEnquiryModal({ source: "TALK_TO_CONSULTANT" })}
          >
            Book a Consultant
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4 lg:gap-8">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            const isLast = idx === steps.length - 1;
            return (
              <div key={s.step} className="relative flex flex-col">
                <Card
                  className={`group relative flex h-full flex-col overflow-hidden shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md ${s.cardClass}`}
                >
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 shadow-xs transition-colors ${s.iconClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`text-2xl font-extrabold transition-colors ${s.numberClass}`}
                      >
                        {s.step}
                      </span>
                    </div>
                    <CardTitle className="text-foreground">{s.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="text-sm leading-relaxed text-foreground/75">
                      {s.desc}
                    </p>
                  </CardContent>
                </Card>

                {!isLast && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 -right-8 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#ED268F]/25 bg-white text-[#ED268F] shadow-sm lg:flex"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none z-10 mx-auto mt-3 flex h-7 w-7 items-center justify-center rounded-full border border-[#ED268F]/25 bg-white text-[#ED268F] shadow-xs sm:hidden"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FeaturedUniversitiesSection() {
  const {
    data: universities = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useFeaturedUniversities(20);

  return (
    <section className="border-y border-border bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="secondary">Featured Institutions</Badge>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Explore Top Global Universities
            </h2>
          </div>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/universities">
              View All Universities
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="animate-pulse">
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-lg bg-muted" />
                    <div className="h-5 w-20 rounded-full bg-muted" />
                  </div>
                  <div className="h-5 w-3/4 rounded bg-muted" />
                  <div className="h-3.5 w-1/2 rounded bg-muted" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="h-3.5 w-full rounded bg-muted" />
                    <div className="h-3.5 w-4/5 rounded bg-muted" />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <div className="h-3.5 w-20 rounded bg-muted" />
                    <div className="h-8 w-24 rounded-full bg-muted" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Unable to load featured universities"
            error={error}
            onRetry={() => refetch()}
          />
        ) : universities.length === 0 ? (
          <EmptyState
            title="No featured universities available"
            description="Browse the full institution directory to search institutions worldwide."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {universities.slice(0, 6).map((uni) => (
              <UniversityCard key={uni.id} uni={uni} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function StudyDestinationsSection() {
  const {
    data: destinations = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useDestinations();

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="secondary">Featured Study Destinations</Badge>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Where Will You Study Next?
          </h2>
        </div>
        <Link
          to="/destinations"
          className="inline-flex items-center gap-1 text-sm font-semibold text-accent underline underline-offset-4 hover:opacity-80"
        >
          View All Destinations
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-2xl border border-border bg-white"
            >
              <div className="aspect-[16/9] bg-muted" />
              <div className="space-y-2 p-5">
                <div className="h-5 w-1/2 rounded bg-muted" />
                <div className="h-3.5 w-full rounded bg-muted" />
                <div className="h-3.5 w-3/4 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load study destinations"
          error={error}
          onRetry={() => refetch()}
        />
      ) : destinations.length === 0 ? (
        <EmptyState
          title="No study destinations available"
          description="Check back soon for updated country study guides."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((dest) => (
            <Link
              key={dest.id}
              to="/destinations/$slug"
              params={{ slug: dest.slug }}
              className="group overflow-hidden rounded-2xl border border-border bg-white shadow-xs transition-all hover:border-[#ED268F]/40 hover:shadow-md"
            >
              <div className="aspect-[16/9] overflow-hidden bg-zinc-200">
                <img
                  src={dest.imageUrl}
                  alt={dest.country}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold text-foreground transition-colors group-hover:text-accent">
                  {dest.country}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {dest.tagline}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function LatestUpdatesSection() {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);
  const blogsQuery = usePublicBlogs();
  const eventsQuery = usePublicEvents();
  const blogs = blogsQuery.data ?? [];
  const events = eventsQuery.data ?? [];

  return (
    <section className="border-t border-border bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                Latest Articles & Student Stories
              </h2>
              <Link
                to="/blogs"
                className="text-sm font-semibold text-accent hover:underline"
              >
                All Blogs →
              </Link>
            </div>
            {blogsQuery.isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 2 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="animate-pulse space-y-2.5 rounded-xl border border-border p-4"
                  >
                    <div className="h-4 w-32 rounded bg-muted" />
                    <div className="h-5 w-3/4 rounded bg-muted" />
                    <div className="h-3.5 w-full rounded bg-muted" />
                  </div>
                ))}
              </div>
            ) : blogsQuery.isError ? (
              <ErrorState
                title="Unable to load articles"
                error={blogsQuery.error}
                onRetry={() => blogsQuery.refetch()}
              />
            ) : blogs.length === 0 ? (
              <EmptyState
                title="No articles published yet"
                description="Check back soon for editorial guides and student stories."
              />
            ) : (
              <div className="space-y-4">
                {blogs.slice(0, 2).map((b) => (
                  <Link
                    key={b.id}
                    to="/blogs/$slug"
                    params={{ slug: b.slug }}
                    className="block rounded-xl border border-border p-4 transition-colors hover:border-[#ED268F]/40 hover:bg-secondary/40"
                  >
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary">{b.category}</Badge>
                      <span>•</span>
                      <span>{formatDate(b.publishedAt)}</span>
                    </div>
                    <h3 className="mt-2 font-semibold text-foreground">
                      {b.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {b.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Upcoming Events & Webinars</h2>
              <Link
                to="/events"
                className="text-sm font-semibold text-accent hover:underline"
              >
                All Events →
              </Link>
            </div>
            {eventsQuery.isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 2 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="animate-pulse space-y-2.5 rounded-xl border border-border p-4"
                  >
                    <div className="h-4 w-28 rounded bg-muted" />
                    <div className="h-5 w-3/4 rounded bg-muted" />
                    <div className="h-3.5 w-full rounded bg-muted" />
                  </div>
                ))}
              </div>
            ) : eventsQuery.isError ? (
              <ErrorState
                title="Unable to load events"
                error={eventsQuery.error}
                onRetry={() => eventsQuery.refetch()}
              />
            ) : events.length === 0 ? (
              <EmptyState
                title="No upcoming events"
                description="Check back soon for webinars and admission fairs."
              />
            ) : (
              <div className="space-y-4">
                {events.slice(0, 2).map((e) => (
                  <Link
                    key={e.id}
                    to="/events/$id"
                    params={{ id: e.id }}
                    className="block rounded-xl border border-border p-4 transition-colors hover:border-[#ED268F]/40 hover:bg-secondary/40"
                  >
                    <div className="flex items-center gap-2 text-xs text-accent font-semibold">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{formatDate(e.eventDate)}</span>
                    </div>
                    <h3 className="mt-2 font-semibold text-foreground">
                      {e.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {stripRichText(e.description)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Signature Dark + Pinkish Glow CTA Banner */}
        <div className="relative mt-14 overflow-hidden rounded-2xl bg-[#141419] px-6 py-12 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-[#ED268F]/30 blur-3xl" />
          <div className="relative space-y-3">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Ready to Start Your International Admission Journey?
            </h2>
            <p className="mx-auto max-w-2xl text-sm text-zinc-300">
              Speak with a FESHIA advisor today. Get personalized institution
              shortlists, document checklists, and visa guidance.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-3">
              <Button
                size="lg"
                variant="accent"
                className="rounded-full px-7"
                onClick={() =>
                  openEnquiryModal({ source: "TALK_TO_CONSULTANT" })
                }
              >
                Talk to a Consultant
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                <Link to="/faqs">Read FAQs</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const TRENDING_STUDY_AREAS = [
  {
    title: "Business & Management",
    subtitle: "3k+ students chose this",
    query: "Business",
    icon: TrendingUp,
  },
  {
    title: "Engineering",
    subtitle: "3k+ students chose this",
    query: "Engineering",
    icon: Wrench,
  },
  {
    title: "IT & Computer Science",
    subtitle: "3k+ students chose this",
    query: "Computer Science",
    icon: Code2,
  },
  {
    title: "Media & Communication",
    subtitle: "3k+ students chose this",
    query: "Media",
    icon: Clapperboard,
  },
  {
    title: "Travel & Hospitality",
    subtitle: "3k+ students chose this",
    query: "Hospitality",
    icon: Globe,
  },
] as const;

export function TrendingStudyAreasSection() {
  return (
    <section className="w-full border-b border-border bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Search across our{" "}
          <span className="text-accent">trending study areas</span>
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {TRENDING_STUDY_AREAS.map((area) => {
            const Icon = area.icon;
            return (
              <Card
                key={area.title}
                className="group flex flex-col items-center justify-between gap-5 rounded-2xl border-border/80 bg-white p-6 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#ED268F]/40 hover:shadow-md"
              >
                <div className="space-y-1">
                  <h3 className="text-base font-bold leading-snug text-foreground">
                    {area.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {area.subtitle}
                  </p>
                </div>
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                  <Icon className="h-7 w-7" />
                </div>
                <Button
                  asChild
                  variant="outline"
                  className="w-full rounded-full border-[#ED268F]/40 text-accent hover:border-[#ED268F] hover:bg-[#ED268F] hover:text-white"
                >
                  <Link
                    to="/universities"
                    search={{ search: area.query }}
                  >
                    Explore
                  </Link>
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const INDUSTRY_PARTNERS: ReadonlyArray<{
  name: string;
  logo: string;
  rounded?: boolean;
}> = [
  {
    name: "THE PIE",
    logo: "https://static.aeccglobal.com/PIE_main_logo_2_c485ee9975.png",
  },
  {
    name: "THE World University Rankings",
    logo: "https://static.aeccglobal.com/the_world_rankings_1024x683_1_removebg_preview_1_f5b45ae51f.png",
  },
  {
    name: "MIA — Migration Institute of Australia",
    logo: "https://static.aeccglobal.com/horizontal_logo_1_removebg_preview_1_1e200461bc.png",
  },
  {
    name: "ECAN",
    logo: "https://static.aeccglobal.com/1586149945_1_removebg_preview_1_82a1323d46.png",
  },
  {
    name: "IEAA — International Education Association of Australia",
    logo: "https://static.aeccglobal.com/IEAA_Inline_LOGO_RGB_1_removebg_preview_1_1_3fc42f59b3.png",
  },
  {
    name: "ICEF",
    logo: "https://static.aeccglobal.com/0012000000ewr_M9_AAI_badge_c805247418.png",
  },
  {
    name: "AIRC — American International Recruitment Council",
    logo: "https://static.aeccglobal.com/AIRC_certificate_71500e4358.png",
  },
  {
    name: "Border Pass",
    logo: "/partners/border-pass.jpg",
    rounded: true,
  },
  {
    name: "Partner",
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSUQuL6xm4ZDyaDUXT9LR3SBmiyMAH1gmMe6aonOUOZJQ&s=10",
  },
];

export function IndustryPartnershipsSection() {
  const track = [...INDUSTRY_PARTNERS, ...INDUSTRY_PARTNERS];

  return (
    <section className="w-full overflow-hidden border-t border-border bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center text-2xl font-bold tracking-tight text-foreground sm:mb-10 sm:text-3xl">
          Our Industry Partnerships
        </h2>
        <div className="marquee-wrapper relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent sm:w-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent sm:w-20"
          />
          <div className="animate-marquee items-center">
            {track.map((partner, idx) => (
              <div
                key={`${partner.name}-${idx}`}
                aria-hidden={idx >= INDUSTRY_PARTNERS.length}
                className="flex h-16 w-36 shrink-0 items-center justify-center px-4 transition-transform duration-200 hover:scale-105 sm:h-20 sm:w-44 sm:px-6"
              >
                <img
                  src={partner.logo}
                  alt={idx < INDUSTRY_PARTNERS.length ? partner.name : ""}
                  loading="lazy"
                  className={`max-h-14 w-auto max-w-full object-contain sm:max-h-16${
                    partner.rounded ? " rounded-lg shadow-xs" : ""
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
