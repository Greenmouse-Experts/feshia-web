import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { usePublicCountriesDirectory } from "@/api/publicApi";
import type { UniversitySearchLevel } from "@/api/types";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const STUDY_LEVEL_OPTIONS: Array<{
  value: UniversitySearchLevel;
  label: string;
}> = [
  { value: "undergraduate", label: "Undergraduate" },
  { value: "postgraduate", label: "Postgraduate" },
  { value: "research", label: "Research" },
  { value: "vocational", label: "Vocational" },
  { value: "english", label: "English" },
];

const DEFAULT_FEATURED_COUNTRIES = [
  "United Kingdom",
  "United States of America",
  "Canada",
  "Germany",
  "China",
  "Russia",
];

interface UniversityFiltersProps {
  country?: string;
  level?: UniversitySearchLevel;
  hasActiveFilters: boolean;
  onCountryChange: (val?: string) => void;
  onLevelChange: (val?: UniversitySearchLevel) => void;
  onClearAll: () => void;
}

export function UniversityFilters({
  country,
  level,
  hasActiveFilters,
  onCountryChange,
  onLevelChange,
  onClearAll,
}: UniversityFiltersProps) {
  const { data: directory } = usePublicCountriesDirectory();
  const [countryQuery, setCountryQuery] = useState("");
  const [showAllCountries, setShowAllCountries] = useState(false);

  const featuredCountries = useMemo(() => {
    const base =
      directory?.featuredCountries && directory.featuredCountries.length > 0
        ? directory.featuredCountries
        : DEFAULT_FEATURED_COUNTRIES;
    return base;
  }, [directory?.featuredCountries]);

  const allCountries = useMemo(() => {
    const list =
      directory?.countries && directory.countries.length > 0
        ? directory.countries
        : DEFAULT_FEATURED_COUNTRIES;
    if (country && !list.includes(country)) {
      return [country, ...list];
    }
    return list;
  }, [directory?.countries, country]);

  const countByCountry = useMemo(() => {
    const map = new Map<string, number>();
    directory?.allDirectoryCountries.forEach((item) => {
      map.set(item.country, item.count);
    });
    return map;
  }, [directory?.allDirectoryCountries]);

  const visibleCountries = useMemo(() => {
    const trimmed = countryQuery.trim().toLowerCase();
    if (trimmed) {
      return allCountries.filter((c) => c.toLowerCase().includes(trimmed));
    }
    if (showAllCountries) {
      return allCountries;
    }
    const base = [...featuredCountries];
    if (country && !base.includes(country)) {
      base.unshift(country);
    }
    return base;
  }, [
    countryQuery,
    showAllCountries,
    allCountries,
    featuredCountries,
    country,
  ]);

  const canExpand =
    allCountries.length > featuredCountries.length && !countryQuery.trim();

  return (
    <aside className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-foreground">Filters</h2>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setCountryQuery("");
              onClearAll();
            }}
            className="text-xs font-medium text-accent transition-colors hover:text-accent/80 hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Destination filter */}
      <div className="pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Destination
          </h3>
          {country && (
            <button
              type="button"
              onClick={() => onCountryChange(undefined)}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              Reset
            </button>
          )}
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={countryQuery}
            onChange={(e) => setCountryQuery(e.target.value)}
            placeholder="Search countries..."
            aria-label="Filter country list"
            className="h-9 rounded-lg pr-8 pl-8 text-xs"
          />
          {countryQuery && (
            <button
              type="button"
              onClick={() => setCountryQuery("")}
              aria-label="Clear country search"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div
          className={cn(
            "flex flex-wrap gap-2",
            (showAllCountries || countryQuery.trim()) &&
              "max-h-64 overflow-y-auto pr-1",
          )}
        >
          {visibleCountries.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">
              No matching countries.
            </p>
          ) : (
            visibleCountries.map((name) => {
              const isSelected = country === name;
              const uniCount = countByCountry.get(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onCountryChange(isSelected ? undefined : name)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    isSelected
                      ? "border-accent bg-accent text-accent-foreground shadow-xs"
                      : "border-border bg-background text-foreground hover:border-accent/50 hover:bg-secondary/60",
                  )}
                >
                  <span className="truncate max-w-[11rem]">{name}</span>
                  {!isSelected &&
                    typeof uniCount === "number" &&
                    uniCount > 0 && (
                      <span className="text-[10px] text-muted-foreground">
                        {uniCount}
                      </span>
                    )}
                  {isSelected && <X className="h-3 w-3 shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {canExpand && (
          <button
            type="button"
            onClick={() => setShowAllCountries((prev) => !prev)}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:text-accent/80"
          >
            {showAllCountries ? (
              <>
                Show fewer
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Show more ({allCountries.length - featuredCountries.length}{" "}
                more)
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Study Level filter */}
      <div className="mt-5 border-t border-border pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Study Level
          </h3>
          {level && (
            <button
              type="button"
              onClick={() => onLevelChange(undefined)}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {STUDY_LEVEL_OPTIONS.map((opt) => {
            const isSelected = level === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onLevelChange(isSelected ? undefined : opt.value)
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  isSelected
                    ? "border-accent bg-accent text-accent-foreground shadow-xs"
                    : "border-border bg-background text-foreground hover:border-accent/50 hover:bg-secondary/60",
                )}
              >
                <span>{opt.label}</span>
                {isSelected && <X className="h-3 w-3 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
