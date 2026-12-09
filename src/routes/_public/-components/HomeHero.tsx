import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Globe2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCmsSection, usePublicCountries } from "@/api/publicApi";
import { useUiStore } from "@/store/uiStore";

const DEFAULT_HERO_CONTENT = {
  headline:
    "Discover Global Universities. Navigate Admissions With Confidence.",
  subheadline:
    "Explore verified institutions across the UK, USA, Canada, Germany, China, and Russia — backed by AI research and dedicated FESHIA advisors.",
  primaryCta: "Explore Universities",
  secondaryCta: "Talk to a Consultant",
};

const DEFAULT_HERO_COUNTRIES = [
  "United Kingdom",
  "United States",
  "Canada",
  "Germany",
  "China",
  "Russia",
];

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

export function HomeHero() {
  const navigate = useNavigate();
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);
  const heroQuery = useCmsSection("home_hero");
  const countriesQuery = usePublicCountries();
  const [slideIdx, setSlideIdx] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [country, setCountry] = useState("ALL");

  const heroContent = heroQuery.data?.content;
  const subheadline =
    heroContent?.subheadline || DEFAULT_HERO_CONTENT.subheadline;
  const primaryCta =
    heroContent?.ctaPrimary ||
    heroContent?.primaryCta ||
    heroContent?.ctaLabel ||
    DEFAULT_HERO_CONTENT.primaryCta;
  const secondaryCta =
    heroContent?.ctaSecondary ||
    heroContent?.secondaryCta ||
    DEFAULT_HERO_CONTENT.secondaryCta;
  const countryOptions =
    countriesQuery.data && countriesQuery.data.length > 0
      ? countriesQuery.data
      : DEFAULT_HERO_COUNTRIES;

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      to: "/universities",
      search: {
        search: searchText.trim() || undefined,
        country: country === "ALL" ? undefined : country,
      },
    });
  };

  const activeSlide = HERO_SLIDES[slideIdx];

  return (
    <section className="relative overflow-hidden bg-[#111115] text-white">
      {/* Visible rotating hero background images */}
      {HERO_SLIDES.map((slide, idx) => (
        <img
          key={slide.word}
          src={slide.image}
          alt={`Study abroad ${slide.word}`}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            idx === slideIdx ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      {/* Subtle directional scrim for text legibility while keeping the background photo clear */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#111115]/80 via-[#111115]/45 to-[#111115]/15" />

      <div className="relative mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 sm:pt-32 sm:pb-24 lg:px-8">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ED268F]/50 bg-[#111115]/60 px-3.5 py-1 text-xs font-semibold text-pink-200 backdrop-blur-xs">
            <Globe2 className="h-3.5 w-3.5 text-[#ED268F]" />
            FESHIA • Global Study Abroad Platform
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1] drop-shadow-sm">
            Explore <span className="text-[#ED268F]">{activeSlide.word}</span>{" "}
            that match your global career aspirations.
          </h1>

          <p className="max-w-2xl text-base text-zinc-100 sm:text-lg leading-relaxed drop-shadow-xs">
            {subheadline}
          </p>

          {/* Integrated Quick Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-white/20 bg-white/95 p-2.5 text-foreground shadow-2xl backdrop-blur-md sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search universities or courses (e.g. UCL, Data Science)..."
                className="border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
              />
            </div>
            <div className="w-full sm:w-48">
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger className="border-0 bg-secondary/70">
                  <SelectValue placeholder="All Destinations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Destinations</SelectItem>
                  {countryOptions.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" variant="accent" className="rounded-xl px-6">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" variant="accent" className="rounded-full">
              <Link to="/universities">
                {primaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-full border-white/40 bg-[#111115]/45 text-white hover:bg-[#ED268F] hover:border-[#ED268F] hover:text-white backdrop-blur-xs"
              onClick={() => openEnquiryModal({ source: "TALK_TO_CONSULTANT" })}
            >
              {secondaryCta}
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="text-pink-100 bg-[#111115]/30 hover:bg-white/15 hover:text-white backdrop-blur-xs"
            >
              <Link to="/ai-search">
                <Sparkles className="h-4 w-4 text-[#ED268F]" />
                Try AI Deep Search
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
