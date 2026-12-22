import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  Building2,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatUniversityLocation, toExternalUrl } from "@/lib/utils";
import { useAuth } from "@/store/authStore";
import { useUniversityGate } from "@/hooks/useUniversityGate";
import type { University } from "@/api/types";

interface UniversityCardProps {
  uni: University;
}

export function UniversityCard({ uni }: UniversityCardProps) {
  const { user } = useAuth();
  const { hasSubmittedEnquiry, handleDetailsClick, handleWebsiteClick } =
    useUniversityGate();
  const isVerified =
    uni.verificationStatus === "VERIFIED" ||
    uni.verificationStatus === "PUBLISHED";
  const isUnlocked = Boolean(user || hasSubmittedEnquiry);
  const locationLabel = formatUniversityLocation(uni);
  const websiteHref = toExternalUrl(uni.website);
  const matchedProgrammes = uni.matchedProgrammes?.slice(0, 5) ?? [];

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          {uni.logoUrl ? (
            <img
              src={uni.logoUrl}
              alt={`${uni.name} logo`}
              className="h-11 w-11 shrink-0 rounded-lg border border-border bg-white object-contain p-1"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" />
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-1.5">
            <Badge variant="outline" className="max-w-[10rem] truncate">
              {uni.country}
            </Badge>
            {isVerified && (
              <Badge variant="success" className="gap-1">
                <BadgeCheck className="h-3 w-3" />
                Verified
              </Badge>
            )}
          </div>
        </div>
        <CardTitle className="mt-3 line-clamp-2 text-base leading-snug">
          {uni.name}
        </CardTitle>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{locationLabel}</span>
        </p>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between space-y-4">
        <div className="space-y-3">
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {uni.overview ?? "Institutional overview unavailable."}
          </p>

          {(uni.institutionType || uni.domain) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {uni.institutionType && (
                <Badge variant="secondary" className="text-[11px]">
                  {uni.institutionType}
                </Badge>
              )}
              {uni.domain && (
                <Badge
                  variant="outline"
                  className="text-[11px] font-normal text-muted-foreground"
                >
                  {uni.domain}
                </Badge>
              )}
            </div>
          )}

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
                    className="rounded-lg bg-card/85 px-2.5 py-2 text-xs shadow-2xs"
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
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
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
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
            <Button asChild size="sm" variant="outline">
              <Link
                to="/universities/$id"
                params={{ id: uni.id }}
                onClick={(e) => handleDetailsClick(e, uni)}
              >
                Know More
              </Link>
            </Button>
            <Button asChild size="sm" variant="accent">
              <Link
                to="/universities/$id"
                params={{ id: uni.id }}
                // onClick={(e) => handleDetailsClick(e, uni)}
              >
                Details
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
