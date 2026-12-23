import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Award,
  BadgeCheck,
  Building2,
  Clock,
  ExternalLink,
  Globe,
  GraduationCap,
  Share2,
  Sparkles,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatUniversityLocation, toExternalUrl } from "@/lib/utils";
import { useAuth } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { useUniversityGate } from "@/hooks/useUniversityGate";
import type { University } from "@/api/types";

interface UniversityCardProps {
  uni: University;
}

export function UniversityCard({ uni }: UniversityCardProps) {
  const { user } = useAuth();
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);
  const { hasSubmittedEnquiry, handleWebsiteClick } = useUniversityGate();
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const coverImageUrl = uni.coverImageUrl?.trim() || null;
  const showCoverImage = Boolean(
    coverImageUrl && failedCoverUrl !== coverImageUrl,
  );

  const isVerified =
    uni.verificationStatus === "VERIFIED" ||
    uni.verificationStatus === "PUBLISHED";
  const isUnlocked = Boolean(user || hasSubmittedEnquiry);
  const locationLabel = formatUniversityLocation(uni);
  const websiteHref = toExternalUrl(uni.website);
  const matchedProgrammes = uni.matchedProgrammes?.slice(0, 5) ?? [];
  const programmesCount = uni.programmes?.length ?? 0;
  const scholarshipsCount = uni.scholarships?.length ?? 0;

  const statusLabel = isVerified
    ? "Verified"
    : uni.verificationStatus
      ? uni.verificationStatus
          .replace(/_/g, " ")
          .toLowerCase()
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : "Listed";

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/universities/${uni.id}`
        : `/universities/${uni.id}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: uni.name, url });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        toast.success("University link copied!");
      }
    } catch {
      // User cancelled share dialog or clipboard unavailable.
    }
  };

  return (
    <Card className="group flex h-full flex-col overflow-hidden rounded-2xl border-border/80 bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-lg">
      {/* Banner header matching reference layout */}
      <div className="relative h-36 w-full overflow-hidden bg-primary">
        {showCoverImage ? (
          <>
            <img
              src={coverImageUrl!}
              alt={`${uni.name} cover`}
              loading="lazy"
              onError={() => setFailedCoverUrl(coverImageUrl)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/20"
            />
          </>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#1f1f2b] via-[#141419] to-[#2c1324]"
            />
            <div
              aria-hidden="true"
              className="absolute -top-10 -right-10 h-36 w-36 rounded-full bg-accent/25 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-8 left-6 h-24 w-32 rounded-full bg-accent/15 blur-2xl"
            />
          </>
        )}

        {/* Top-left floating logo tile */}
        <div className="absolute top-3.5 left-3.5 flex h-16 w-16 items-center justify-center rounded-xl border border-white/20 bg-white p-2 shadow-md">
          {uni.logoUrl ? (
            <img
              src={uni.logoUrl}
              alt={`${uni.name} logo`}
              loading="lazy"
              className="h-full w-full object-contain"
            />
          ) : (
            <Building2 className="h-7 w-7 text-primary/80" />
          )}
        </div>

        {/* Top-right share action */}
        <button
          type="button"
          onClick={handleShare}
          aria-label={`Share ${uni.name}`}
          className="absolute top-3.5 right-3.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition-colors hover:bg-white/25"
        >
          <Share2 className="h-4 w-4" />
        </button>

        {/* Bottom-left & bottom-right overlay status pills (real API data only) */}
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-1.5">
          {isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-950 shadow-xs">
              <BadgeCheck className="h-3 w-3" />
              Verified
            </span>
          ) : uni.isFeatured ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-950 shadow-xs">
              <Sparkles className="h-3 w-3" />
              Featured
            </span>
          ) : (
            <span />
          )}

          {scholarshipsCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
              <Award className="h-3 w-3" />
              Scholarship Available
            </span>
          ) : (
            <span className="max-w-[9.5rem] truncate rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-primary shadow-xs">
              {uni.country}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="space-y-4">
          {/* Identity */}
          <div>
            <h3 className="line-clamp-2 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-accent">
              <Link to="/universities/$id" params={{ id: uni.id }}>
                {uni.name}
              </Link>
            </h3>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {locationLabel}
            </p>
          </div>

          {/* 2x2 icon-metric metadata grid from real API fields */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-border/70 pt-3.5">
            <div className="flex min-w-0 items-start gap-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-accent/70" />
              <div className="min-w-0">
                <p className="text-[11px] leading-tight text-muted-foreground">
                  Type
                </p>
                <p className="truncate text-xs font-semibold text-foreground">
                  {uni.institutionType || "Not specified"}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-start gap-2">
              <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-accent/70" />
              <div className="min-w-0">
                <p className="text-[11px] leading-tight text-muted-foreground">
                  Programmes
                </p>
                <p className="truncate text-xs font-semibold text-foreground">
                  {programmesCount > 0
                    ? `${programmesCount} Listed`
                    : matchedProgrammes.length > 0
                      ? `${matchedProgrammes.length} Matched`
                      : "See Details"}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-start gap-2">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-accent/70" />
              <div className="min-w-0">
                <p className="text-[11px] leading-tight text-muted-foreground">
                  Domain
                </p>
                <p className="truncate text-xs font-semibold text-foreground">
                  {uni.domain || "Unavailable"}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-start gap-2">
              {scholarshipsCount > 0 ? (
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-accent/70" />
              ) : (
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent/70" />
              )}
              <div className="min-w-0">
                <p className="text-[11px] leading-tight text-muted-foreground">
                  {scholarshipsCount > 0 ? "Scholarships" : "Status"}
                </p>
                <p className="truncate text-xs font-semibold text-foreground">
                  {scholarshipsCount > 0
                    ? `${scholarshipsCount} Available`
                    : statusLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Matched Programmes (shown when subject/level filter returns matches) */}
          {matchedProgrammes.length > 0 && (
            <div className="rounded-xl border border-accent/20 bg-secondary/50 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-secondary-foreground uppercase">
                <GraduationCap className="h-3.5 w-3.5 text-accent" />
                Matching Programmes ({matchedProgrammes.length})
              </div>
              <ul className="space-y-2">
                {matchedProgrammes.map((prog, idx) => (
                  <li
                    key={prog.id ?? `${prog.courseName}-${idx}`}
                    className="rounded-lg bg-card/90 px-2.5 py-2 text-xs shadow-2xs"
                  >
                    <p className="font-semibold text-foreground">
                      {prog.courseName}
                    </p>
                    {(prog.level || prog.duration || prog.tuition) && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        {prog.level && (
                          <span className="inline-flex items-center gap-1 capitalize">
                            <GraduationCap className="h-3 w-3 text-accent/80" />
                            {prog.level}
                          </span>
                        )}
                        {prog.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-accent/80" />
                            {prog.duration}
                          </span>
                        )}
                        {prog.tuition && (
                          <span className="inline-flex items-center gap-1">
                            <Wallet className="h-3 w-3 text-accent/80" />
                            {prog.tuition}
                          </span>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer actions preserving guest enquiry gating */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          {websiteHref ? (
            isUnlocked ? (
              <a
                href={websiteHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Official Site
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={(e) => handleWebsiteClick(e, uni, websiteHref)}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Official Site
                <ExternalLink className="h-3 w-3" />
              </button>
            )
          ) : (
            <span className="text-xs text-muted-foreground">
              Site unavailable
            </span>
          )}

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() =>
                openEnquiryModal({
                  source: "UNIVERSITY_KNOW_MORE",
                  universityId: uni.id,
                  universityName: uni.name,
                  destinationCountry: uni.country,
                })
              }
            >
              Know More
            </Button>
            <Button asChild size="sm" variant="accent" className="rounded-full">
              <Link to="/universities/$id" params={{ id: uni.id }}>
                Details
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
