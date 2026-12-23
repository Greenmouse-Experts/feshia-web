import { createFileRoute } from "@tanstack/react-router";
import { Compass, Eye, HeartHandshake, Mail, Target } from "lucide-react";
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
  },
  {
    key: "what_we_do",
    legacyKey: "whatWeDo",
    defaultTitle: "What We Do",
    icon: HeartHandshake,
  },
  {
    key: "our_mission",
    legacyKey: "ourMission",
    defaultTitle: "Our Mission",
    icon: Target,
  },
  {
    key: "our_vision",
    legacyKey: "ourVision",
    defaultTitle: "Our Vision",
    icon: Eye,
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
      key: cfg.key,
      title,
      body,
      icon: cfg.icon,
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

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        {sectionsQuery.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} className="animate-pulse">
                <CardHeader className="space-y-2">
                  <div className="h-5 w-40 rounded bg-muted" />
                </CardHeader>
                <CardContent className="space-y-2">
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
                  className="transition-all hover:border-[#ED268F]/40"
                >
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-accent" />
                      {b.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {b.body || "Details coming soon."}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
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
                    <p className="text-xs font-semibold text-foreground">
                      {office.region}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {office.email}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <HowItWorksSection />
      <IndustryPartnershipsSection />
    </>
  );
}
