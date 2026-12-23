import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Globe2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCmsSection } from "@/api/publicApi";
import { useUiStore } from "@/store/uiStore";
import {
  CourseSearchBar,
  type CourseSearchQuery,
} from "./CourseSearchBar";

const HERO_SLIDES = [
  {
    word: "universities",
    image:
      "https://res.cloudinary.com/greenmouse-tech/image/upload/v1750798784/feshia%20Images/ee_xqsqvy.png",
  },
  {
    word: "countries",
    image:
      "https://res.cloudinary.com/greenmouse-tech/image/upload/v1750798784/feshia%20Images/e_phuaht.png",
  },
  {
    word: "courses",
    image:
      "https://res.cloudinary.com/greenmouse-tech/image/upload/v1750798783/feshia%20Images/f485edaabae2d8781953e293e65c57b7_u0fjuq.png",
  },
] as const;

const SEARCH_BY_CARDS = [
  {
    mode: "careers" as const,
    label: "Careers",
    icon: Briefcase,
  },
  {
    mode: "universities" as const,
    label: "Universities",
    icon: Building2,
  },
  {
    mode: "destinations" as const,
    label: "Destinations",
    icon: Globe2,
  },
];

export function HomeHero() {
  const navigate = useNavigate();
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);
  const heroQuery = useCmsSection("hero");
  const [slideIdx, setSlideIdx] = useState(0);

  const heroContent = heroQuery.data?.content;
  const badge = heroContent?.badge?.trim() || heroContent?.eyebrow?.trim() || "";
  const headline = heroContent?.headline?.trim() || "";
  const subheadline = heroContent?.subheadline?.trim() || "";
  const primaryCta =
    heroContent?.ctaPrimary?.trim() ||
    heroContent?.primaryCta?.trim() ||
    heroContent?.ctaLabel?.trim() ||
    "";
  const secondaryCta =
    heroContent?.ctaSecondary?.trim() ||
    heroContent?.secondaryCta?.trim() ||
    "";
  const customHeroImage =
    heroContent?.backgroundImage?.trim() || heroContent?.imageUrl?.trim();
  const slides = customHeroImage
    ? [{ word: "featured", image: customHeroImage }, ...HERO_SLIDES]
    : HERO_SLIDES;

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    if (slideIdx >= slides.length) {
      setSlideIdx(0);
    }
  }, [slideIdx, slides.length]);

  const handleCourseSearch = (query: CourseSearchQuery) => {
    navigate({
      to: "/universities",
      search: {
        mode: "courses",
        subject: query.subject || undefined,
        country: query.country || undefined,
        level: query.level || undefined,
      },
    });
  };

  const renderHeadline = (text: string) => {
    const parts = text.split(/(FESHIA)/g);
    return parts.map((part, idx) =>
      part === "FESHIA" ? (
        <span key={idx} className="text-[#ED268F]">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      ),
    );
  };

  return (
    <section className="relative overflow-hidden bg-[#111115] text-white">
      {/* Visible rotating hero background images */}
      {slides.map((slide, idx) => (
        <img
          key={`${slide.word}-${idx}`}
          src={slide.image}
          alt={`Study abroad ${slide.word}`}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            idx === slideIdx ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      {/* Subtle directional scrim for text legibility while keeping the background photo clear */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#111115]/80 via-[#111115]/60 to-[#111115]/85" />

      <div className="relative mx-auto max-w-6xl px-4 pt-28 pb-14 sm:px-6 sm:pt-32 sm:pb-16 lg:px-8">
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          {badge && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ED268F]/50 bg-[#111115]/60 px-3.5 py-1 text-xs font-semibold text-pink-200 backdrop-blur-xs">
              <Globe2 className="h-3.5 w-3.5 text-[#ED268F]" />
              {badge}
            </div>
          )}

          {heroQuery.isLoading ? (
            <div className="space-y-3 py-2">
              <div className="mx-auto h-10 w-4/5 animate-pulse rounded-xl bg-white/15 sm:h-12" />
              <div className="mx-auto h-5 w-2/3 animate-pulse rounded-lg bg-white/10" />
            </div>
          ) : (
            <>
              {headline && (
                <h1 className="text-3xl font-extrabold tracking-tight leading-[1.12] drop-shadow-sm sm:text-5xl">
                  {renderHeadline(headline)}
                </h1>
              )}
              {subheadline && (
                <p className="mx-auto max-w-2xl text-base leading-relaxed text-zinc-100 drop-shadow-xs sm:text-lg">
                  {subheadline}
                </p>
              )}
            </>
          )}
        </div>

        {/* AECC-style 3-field floating search bar + recent searches */}
        <CourseSearchBar
          onSearch={handleCourseSearch}
          className="mx-auto mt-8 max-w-5xl"
        />

        {/* 3 "Search by" cross-vertical cards */}
        <div className="mx-auto mt-5 grid max-w-4xl gap-3 sm:grid-cols-3">
          {SEARCH_BY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.mode}
                to="/universities"
                search={{ mode: card.mode }}
                className="group flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/95 px-4 py-3.5 text-foreground shadow-lg transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-xl"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-muted-foreground">
                      Search by
                    </span>
                    <span className="block truncate text-sm font-bold text-foreground">
                      {card.label}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
              </Link>
            );
          })}
        </div>

        {/* Action & helper row driven by CMS CTAs */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {primaryCta && (
            <Button asChild size="lg" variant="accent" className="rounded-full">
              <Link to="/universities">
                {primaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
          {secondaryCta && (
            <Button
              size="lg"
              variant="outline"
              className="rounded-full border-white/40 bg-[#111115]/45 text-white backdrop-blur-xs hover:border-[#ED268F] hover:bg-[#ED268F] hover:text-white"
              onClick={() => openEnquiryModal({ source: "TALK_TO_CONSULTANT" })}
            >
              {secondaryCta}
            </Button>
          )}
          <Button
            asChild
            size="lg"
            variant="ghost"
            className="bg-[#111115]/30 text-pink-100 backdrop-blur-xs hover:bg-white/15 hover:text-white"
          >
            <Link to="/ai-search">
              <Sparkles className="h-4 w-4 text-[#ED268F]" />
              Try AI Deep Search
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
