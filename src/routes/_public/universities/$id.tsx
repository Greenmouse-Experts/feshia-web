import { useEffect, useRef } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Globe,
  MapPin,
} from "lucide-react";
import { useUniversity } from "@/api/publicApi";
import { ErrorState } from "@/components/layout/ErrorState";
import { PageLoader } from "@/components/layout/PageLoader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatDate,
  formatUniversityLocation,
  toExternalUrl,
} from "@/lib/utils";
import { useUiStore } from "@/store/uiStore";
import { useAuth } from "@/store/authStore";
import { useUniversityGate } from "@/hooks/useUniversityGate";

export const Route = createFileRoute("/_public/universities/$id")({
  component: UniversityDetailPage,
});

const INSTITUTION_GATE_DELAY_MS = 3000;

function UniversityDetailPage() {
  const { id } = Route.useParams();
  const { data: uni, isLoading, isError, error, refetch } = useUniversity(id);
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);
  const { user } = useAuth();
  const { hasSubmittedEnquiry, handleWebsiteClick } = useUniversityGate();
  const promptedUniIdRef = useRef<string | null>(null);
  const prevUserRef = useRef(user);

  useEffect(() => {
    const justLoggedOut = Boolean(prevUserRef.current) && !user;
    prevUserRef.current = user;

    if (!uni) return;

    // Avoid popping the guest gate immediately after a user signs out.
    if (justLoggedOut) {
      promptedUniIdRef.current = uni.id;
      return;
    }

    if (user || hasSubmittedEnquiry || promptedUniIdRef.current === uni.id) return;
    promptedUniIdRef.current = uni.id;

    const timer = window.setTimeout(() => {
      const state = useUiStore.getState();
      if (state.hasSubmittedEnquiry || state.enquiryModalOpen) return;
      openEnquiryModal({
        source: "UNIVERSITY_KNOW_MORE",
        universityId: uni.id,
        universityName: uni.name,
        destinationCountry: uni.country,
        gateReason: "INSTITUTION_DETAILS",
      });
    }, INSTITUTION_GATE_DELAY_MS);

    return () => window.clearTimeout(timer);
    // Keyed by institution id so refetches returning a new object identity
    // do not cancel the pending prompt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uni?.id, user, hasSubmittedEnquiry, openEnquiryModal]);

  if (isLoading) return <PageLoader label="Loading institution details..." />;
  if (isError || !uni) {
    return (
      <>
        <div className="h-20 bg-[#141419]" />
        <div className="mx-auto max-w-4xl px-4 py-16">
          <ErrorState
            title="Unable to load institution"
            error={error}
            onRetry={() => refetch()}
            backTo="/universities"
            backLabel="Back to Directory"
          />
        </div>
      </>
    );
  }

  const locationLabel = formatUniversityLocation(uni);
  const isVerified =
    uni.verificationStatus === "VERIFIED" ||
    uni.verificationStatus === "PUBLISHED";
  const websiteHref = toExternalUrl(uni.website);
  const scholarships = uni.scholarships ?? [];
  const admissionRequirements = uni.admissionRequirements ?? [];

  return (
    <>
      <div className="h-20 bg-[#141419]" />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <Link
          to="/universities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Institution Directory
        </Link>

        <Card>
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                {uni.logoUrl && (
                  <img
                    src={uni.logoUrl}
                    alt={`${uni.name} logo`}
                    className="h-14 w-14 shrink-0 rounded-xl border border-border bg-white object-contain p-1.5"
                  />
                )}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">{uni.country}</Badge>
                    {uni.institutionType && (
                      <Badge variant="secondary">{uni.institutionType}</Badge>
                    )}
                    {uni.domain && (
                      <Badge variant="outline">{uni.domain}</Badge>
                    )}
                    {isVerified && (
                      <Badge variant="success" className="gap-1">
                        <BadgeCheck className="h-3 w-3" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {uni.name}
                  </h1>
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span>{locationLabel}</span>
                  </p>
                  {uni.address && (
                    <p className="text-xs text-muted-foreground">
                      {uni.address}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {websiteHref &&
                  (user || hasSubmittedEnquiry ? (
                    <Button asChild variant="outline">
                      <a href={websiteHref} target="_blank" rel="noreferrer">
                        <Globe className="h-4 w-4" />
                        Official Website
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => handleWebsiteClick(e, uni, websiteHref)}
                    >
                      <Globe className="h-4 w-4" />
                      Official Website
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  ))}
                <Button
                  variant="accent"
                  onClick={() =>
                    openEnquiryModal({
                      source: "UNIVERSITY_KNOW_MORE",
                      universityId: uni.id,
                      universityName: uni.name,
                      destinationCountry: uni.country,
                    })
                  }
                >
                  Know More & Enquire
                </Button>
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Institutional Overview
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                {uni.overview ?? "Overview unavailable from public directory."}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-accent" />
              Available Programmes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {uni.programmes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No programmes have been catalogued for this institution yet.
                Speak with a FESHIA advisor for bespoke course matching.
              </p>
            ) : (
              uni.programmes.map((prog) => {
                const entryUrl = toExternalUrl(prog.entryRequirementsUrl);
                return (
                  <div
                    key={prog.id}
                    className="rounded-xl border border-border p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {prog.courseName}
                        </h3>
                        {(prog.subjectArea ||
                          prog.duration ||
                          prog.studyMode) && (
                          <p className="text-xs text-muted-foreground">
                            {[prog.subjectArea, prog.duration, prog.studyMode]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        )}
                      </div>
                      <Badge variant="secondary">{prog.level}</Badge>
                    </div>
                    <div className="grid gap-3 pt-1 text-xs sm:grid-cols-3">
                      <div>
                        <span className="font-medium text-muted-foreground">
                          Tuition:{" "}
                        </span>
                        <span
                          className={
                            prog.tuition
                              ? "text-foreground"
                              : "text-amber-700 italic"
                          }
                        >
                          {prog.tuition ?? "Unavailable (verify with advisor)"}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-muted-foreground">
                          Intakes:{" "}
                        </span>
                        <span
                          className={
                            prog.intakes
                              ? "text-foreground"
                              : "text-amber-700 italic"
                          }
                        >
                          {prog.intakes ?? "Unavailable"}
                        </span>
                      </div>
                      <div>
                        <Button
                          size="sm"
                          variant="link"
                          className="h-auto p-0 text-xs"
                          onClick={() =>
                            openEnquiryModal({
                              source: "UNIVERSITY_KNOW_MORE",
                              universityId: uni.id,
                              universityName: uni.name,
                              destinationCountry: uni.country,
                              programmeInterest: prog.courseName,
                            })
                          }
                        >
                          Enquire about this course →
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium">Requirements: </span>
                      {prog.requirements ??
                        "Unavailable — speak with a FESHIA consultant."}
                    </p>
                    {entryUrl && (
                      <div>
                        {user || hasSubmittedEnquiry ? (
                          <a
                            href={entryUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                          >
                            Official Entry Requirements
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) =>
                              handleWebsiteClick(e, uni, entryUrl, {
                                programmeInterest: prog.courseName,
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent hover:underline"
                          >
                            Official Entry Requirements
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {scholarships.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-accent" />
                Scholarships &amp; Funding
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {scholarships.map((sch) => {
                const sourceHref = toExternalUrl(sch.sourceUrl);
                const awardAmount = sch.value
                  ? [sch.currency, sch.value].filter(Boolean).join(" ")
                  : null;
                return (
                  <div
                    key={sch.id}
                    className="rounded-xl border border-border p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm text-foreground">
                        {sch.name}
                      </h3>
                      {awardAmount && (
                        <Badge variant="accent">{awardAmount}</Badge>
                      )}
                    </div>
                    {sch.eligibility && (
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Eligibility:{" "}
                        </span>
                        {sch.eligibility}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      {sch.deadline ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-accent" />
                          Deadline: {formatDate(sch.deadline)}
                        </span>
                      ) : (
                        <span>Check official page for application dates</span>
                      )}
                      {sourceHref &&
                        (user || hasSubmittedEnquiry ? (
                          <a
                            href={sourceHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                          >
                            Scholarship Details
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) =>
                              handleWebsiteClick(e, uni, sourceHref)
                            }
                            className="inline-flex cursor-pointer items-center gap-1 font-medium text-accent hover:underline"
                          >
                            Scholarship Details
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {admissionRequirements.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-accent" />
                Admission Requirements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {admissionRequirements.map((req) => {
                const sourceHref = toExternalUrl(req.sourceUrl);
                const typeLabel = req.requirementType
                  .replace(/_/g, " ")
                  .toLowerCase()
                  .replace(/\b\w/g, (c) => c.toUpperCase());
                return (
                  <div
                    key={req.id}
                    className="rounded-xl border border-border p-4 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="outline">{typeLabel}</Badge>
                      {sourceHref &&
                        (user || hasSubmittedEnquiry ? (
                          <a
                            href={sourceHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                          >
                            Official Requirement
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) =>
                              handleWebsiteClick(e, uni, sourceHref)
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-accent hover:underline"
                          >
                            Official Requirement
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        ))}
                    </div>
                    <p className="text-sm text-foreground">{req.description}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {uni.tuitionDisclaimer && (
          <div className="flex items-start gap-2 rounded-xl border border-border bg-secondary/40 p-4 text-xs text-muted-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>{uni.tuitionDisclaimer}</p>
          </div>
        )}
      </div>
    </>
  );
}
