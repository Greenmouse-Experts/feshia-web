import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { toast } from "sonner";
import { extract_message } from "@/api/client";
import { useAiDeepSearch, type AiDeepSearchResult } from "@/api/publicApi";
import { ErrorState } from "@/components/layout/ErrorState";
import { PublicPageBanner } from "@/components/layout/PublicPageBanner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/utils";
import { useUiStore } from "@/store/uiStore";
import { useUniversityGate } from "@/hooks/useUniversityGate";

export const Route = createFileRoute("/_public/ai-search")({
  component: AiSearchPage,
});

function AiSearchPage() {
  const [query, setQuery] = useState(
    "MSc Data Science universities in UK or Canada with WAEC/IELTS info",
  );
  const [country, setCountry] = useState("ALL");
  const [result, setResult] = useState<AiDeepSearchResult | null>(null);
  const searchMutation = useAiDeepSearch();
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);
  const { handleDetailsClick } = useUniversityGate();

  const runSearch = async () => {
    if (!query.trim()) return;
    try {
      const res = await searchMutation.mutateAsync({
        query,
        country,
        sessionId: result?.sessionId,
      });
      setResult(res);
    } catch (err) {
      toast.error(extract_message(err, "AI deep search failed"));
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSearch();
  };

  return (
    <>
      <PublicPageBanner
        eyebrow="AI Research Assistant"
        title="AI-Powered Deep Search"
        description="Ask natural-language questions about universities, programmes, tuition, and visa pathways across approved educational sources."
        breadcrumbLabel="AI Deep Search"
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <Card>
          <CardContent className="p-5">
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. Tuition-free Master's in Informatics in Germany..."
                  className="pl-9"
                />
              </div>
              <div className="w-full sm:w-52">
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Countries" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Countries</SelectItem>
                    <SelectItem value="United Kingdom">
                      United Kingdom
                    </SelectItem>
                    <SelectItem value="United States">USA</SelectItem>
                    <SelectItem value="Canada">Canada</SelectItem>
                    <SelectItem value="Germany">Germany</SelectItem>
                    <SelectItem value="China">China</SelectItem>
                    <SelectItem value="Russia">Russia</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                variant="accent"
                disabled={searchMutation.isPending}
              >
                {searchMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Deep Search
              </Button>
            </form>
          </CardContent>
        </Card>

        {searchMutation.isError && (
          <ErrorState
            title="AI Deep Search failed"
            error={searchMutation.error}
            onRetry={runSearch}
          />
        )}

        {result && (
          <div className="space-y-6">
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>{result.disclaimer}</p>
            </div>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <CardTitle>AI Research Summary</CardTitle>
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() =>
                    openEnquiryModal({
                      source: "AI_SEARCH",
                      destinationCountry: country === "ALL" ? "" : country,
                    })
                  }
                >
                  <UserRoundCheck className="h-4 w-4" />
                  Talk to a Consultant
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-foreground">
                  {result.summary}
                </p>
                <div className="border-t border-border pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Source References
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    {result.sources.map((s) => {
                      const isExternal = s.url.startsWith("http");
                      return (
                        <li
                          key={s.title + s.url}
                          className="flex items-center justify-between gap-2"
                        >
                          {isExternal ? (
                            <a
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-accent hover:underline"
                            >
                              {s.title}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <Link
                              to={s.url as "/destinations"}
                              className="inline-flex items-center gap-1 text-accent hover:underline"
                            >
                              {s.title}
                            </Link>
                          )}
                          <span className="text-muted-foreground">
                            Synced {formatDate(s.retrievedAt)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </CardContent>
            </Card>

            {result.destinations.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Matched Study Destinations ({result.destinations.length})
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {result.destinations.map((dest) => (
                    <Card key={dest.id}>
                      <CardContent className="space-y-2 p-5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold">{dest.country}</h3>
                          <Badge variant="outline">Destination Guide</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {dest.description}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <Button asChild size="sm" variant="outline">
                            <Link
                              to="/destinations/$slug"
                              params={{ slug: dest.slug }}
                            >
                              Explore {dest.country}
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="accent"
                            onClick={() =>
                              openEnquiryModal({
                                source: "AI_SEARCH",
                                destinationCountry: dest.country,
                              })
                            }
                          >
                            Know More
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {result.programmes.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Matched Programmes ({result.programmes.length})
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {result.programmes.map((prog) => (
                    <Card key={prog.id}>
                      <CardContent className="space-y-2 p-5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-sm">
                            {prog.courseName}
                          </h3>
                          {prog.level && (
                            <Badge variant="secondary">{prog.level}</Badge>
                          )}
                        </div>
                        {prog.tuition && (
                          <p className="text-xs text-muted-foreground">
                            Tuition: {prog.tuition}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {result.universities.map((u) => (
                <Card key={u.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold">{u.name}</h3>
                      <Badge variant="outline">{u.country}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {u.overview ?? "Overview unavailable."}
                    </p>
                    <div className="flex justify-between pt-1">
                      <Button asChild size="sm" variant="outline">
                        <Link
                          to="/universities/$id"
                          params={{ id: u.id }}
                          onClick={(e) => handleDetailsClick(e, u)}
                        >
                          View Institution
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() =>
                          openEnquiryModal({
                            source: "AI_SEARCH",
                            universityId: u.id,
                            universityName: u.name,
                            destinationCountry: u.country,
                          })
                        }
                      >
                        Know More
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
