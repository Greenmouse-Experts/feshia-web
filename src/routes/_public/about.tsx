import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Compass,
  Eye,
  Globe,
  HeartHandshake,
  Mail,
  Target,
} from "lucide-react";
import { useCmsSection, usePublicCmsSections } from "@/api/publicApi";
import { PublicPageBanner } from "@/components/layout/PublicPageBanner";
import { ErrorState } from "@/components/layout/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HowItWorksSection } from "./-components/HowItWorksSection";
import { IndustryPartnershipsSection } from "./-components/IndustryPartnershipsSection";

export const Route = createFileRoute("/_public/about")({
  component: AboutPage,
});

const SECTION_CONFIG = [
  {
    key: "our_story",
    legacyKey: "ourStory",
    defaultTitle: "Our Story",
    icon: Compass,
    accentBarClass: "bg-gradient-to-r from-[#ED268F] via-pink-400 to-rose-300",
    iconBadgeClass:
      "border-[#ED268F]/20 bg-[#ED268F]/10 text-[#ED268F] group-hover:bg-[#ED268F] group-hover:text-white",
    cardTintClass:
      "from-white via-white to-[#fff5f9]/70 hover:border-[#ED268F]/40",
  },
  {
    key: "what_we_do",
    legacyKey: "whatWeDo",
    defaultTitle: "What We Do",
    icon: HeartHandshake,
    accentBarClass:
      "bg-gradient-to-r from-fuchsia-600 via-fuchsia-400 to-purple-300",
    iconBadgeClass:
      "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-600 group-hover:bg-fuchsia-600 group-hover:text-white",
    cardTintClass:
      "from-white via-white to-fuchsia-50/50 hover:border-fuchsia-300/70",
  },
  {
    key: "our_mission",
    legacyKey: "ourMission",
    defaultTitle: "Our Mission",
    icon: Target,
    accentBarClass:
      "bg-gradient-to-r from-indigo-600 via-indigo-400 to-blue-300",
    iconBadgeClass:
      "border-indigo-200 bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white",
    cardTintClass:
      "from-white via-white to-indigo-50/50 hover:border-indigo-300/70",
  },
  {
    key: "our_vision",
    legacyKey: "ourVision",
    defaultTitle: "Our Vision",
    icon: Eye,
    accentBarClass:
      "bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300",
    iconBadgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white",
    cardTintClass:
      "from-white via-white to-emerald-50/50 hover:border-emerald-300/70",
  },
] as const;

const REGIONAL_OFFICE_EMAILS = [
  { region: "United Kingdom", email: "ukoffice@feshia.com" },
  { region: "Canada", email: "canadaoffice@feshia.com" },
  { region: "Europe", email: "europeoffice@feshia.com" },
  { region: "United States", email: "usaoffice@feshia.com" },
  { region: "Asia", email: "asiaoffice@feshia.com" },
  { region: "Africa", email: "africaoffice@feshia.com" },
  { region: "Australia", email: "australiaoffice@feshia.com" },
] as const;

function AboutPage() {
  const sectionsQuery = usePublicCmsSections();
  const heroQuery = useCmsSection("hero");

  const sectionMap = new Map(
    (sectionsQuery.data ?? []).map((s) => [s.sectionKey, s]),
  );

  const aboutUsSection = sectionMap.get("about_us");
  const heroSection = heroQuery.data ?? sectionMap.get("home_hero");

  const bannerTitle = aboutUsSection?.content?.title?.trim() || "About FESHIA";
  const bannerDescription =
    aboutUsSection?.content?.summary?.trim() ||
    heroSection?.content?.subheadline?.trim() ||
    "Unifying global institution discovery, AI-assisted research, and dedicated human admission advisory.";

  const blocks = SECTION_CONFIG.map((cfg) => {
    const sec = sectionMap.get(cfg.key);
    const title =
      sec?.content?.title?.trim() || sec?.title?.trim() || cfg.defaultTitle;
    const body =
      sec?.content?.body?.trim() ||
      sec?.content?.[cfg.legacyKey]?.trim() ||
      aboutUsSection?.content?.[cfg.legacyKey]?.trim() ||
      (cfg.key === "our_mission"
        ? aboutUsSection?.content?.mission?.trim()
        : "") ||
      "";
    return {
      ...cfg,
      title,
      body,
    };
  });

  const hasAnyContent = blocks.some((b) => Boolean(b.body));
  const showError =
    !sectionsQuery.isLoading && !hasAnyContent && sectionsQuery.isError;

  return (
    <>
      <PublicPageBanner
        eyebrow="Our Platform"
        title={bannerTitle}
        description={bannerDescription}
        breadcrumbLabel="About Us"
      />

      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50/90 via-white to-[#fff5f9]/40">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] opacity-35 [background-size:24px_24px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#ED268F]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-fuchsia-400/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          {sectionsQuery.isLoading ? (
            <div className="grid gap-6 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Card
                  key={idx}
                  className="overflow-hidden border-border/70 bg-white/90 shadow-sm animate-pulse"
                >
                  <div className="h-1 w-full bg-muted" />
                  <CardHeader className="flex flex-row items-center gap-3.5 space-y-0 pb-3">
                    <div className="h-11 w-11 rounded-xl bg-muted" />
                    <div className="h-5 w-40 rounded bg-muted" />
                  </CardHeader>
                  <CardContent className="space-y-2.5 pt-0">
                    <div className="h-3.5 w-full rounded bg-muted" />
                    <div className="h-3.5 w-5/6 rounded bg-muted" />
                    <div className="h-3.5 w-2/3 rounded bg-muted" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : showError ? (
            <ErrorState
              title="Unable to load About Us content"
              error={sectionsQuery.error}
              onRetry={() => {
                sectionsQuery.refetch();
                heroQuery.refetch();
              }}
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {blocks.map((b) => {
                const Icon = b.icon;
                return (
                  <Card
                    key={b.key}
                    className={`group overflow-hidden border-border/80 bg-gradient-to-br shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${b.cardTintClass}`}
                  >
                    <div className={`h-1 w-full ${b.accentBarClass}`} />
                    <CardHeader className="flex flex-row items-center gap-3.5 space-y-0 pb-3">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 ${b.iconBadgeClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <CardTitle className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                        {b.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                        {b.body || "Details coming soon."}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-white via-white to-[#fff5f9]/60 shadow-sm">
            <div className="border-b border-border/70 bg-gradient-to-r from-slate-50/80 via-white to-[#fff5f9]/50 px-6 py-6 sm:px-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ED268F]/20 bg-[#ED268F]/10 text-[#ED268F]">
                    <Globe className="h-5 w-5" />
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                      Global Office Contacts
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Connect directly with our regional advisory offices by email.
                    </p>
                  </div>
                </div>
                <span className="inline-flex w-fit items-center rounded-full border border-[#ED268F]/25 bg-[#ED268F]/10 px-3 py-1 text-xs font-semibold text-[#ED268F]">
                  {REGIONAL_OFFICE_EMAILS.length} Regional Offices
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {REGIONAL_OFFICE_EMAILS.map((office) => (
                  <a
                    key={office.email}
                    href={`mailto:${office.email}`}
                    className="group flex items-start justify-between gap-2.5 rounded-xl border border-border/80 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ED268F]/40 hover:bg-[#fff8fb] hover:shadow-sm"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-secondary/40 text-accent transition-colors duration-200 group-hover:border-[#ED268F]/25 group-hover:bg-[#ED268F] group-hover:text-white">
                        <Mail className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          {office.region}
                        </p>
                        <p className="truncate text-xs text-muted-foreground group-hover:text-foreground/80">
                          {office.email}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ED268F]" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <HowItWorksSection />
      <IndustryPartnershipsSection />
    </>
  );
}
