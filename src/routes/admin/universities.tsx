import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ExternalLink,
  Globe,
  Loader2,
  Search,
  Star,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import {
  useAdminCountries,
  useAdminUniversities,
  useToggleUniversityFeatured,
} from "@/api/adminApi";
import { extract_message } from "@/api/client";
import type { University } from "@/api/types";
import { Pagination } from "@/components/data-display/Pagination";
import { EmptyState } from "@/components/layout/EmptyState";
import { ErrorState } from "@/components/layout/ErrorState";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageLoader } from "@/components/layout/PageLoader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { TuitionFeesModal } from "./-components/TuitionFeesModal";

const searchSchema = z.object({
  search: z.string().optional(),
  country: z.string().optional(),
  featured: z.enum(["ALL", "FEATURED"]).optional().catch("ALL"),
  page: z.coerce.number().int().min(1).optional().catch(1),
});

export const Route = createFileRoute("/admin/universities")({
  validateSearch: (search) => searchSchema.parse(search),
  component: AdminUniversitiesPage,
});

const FALLBACK_COUNTRIES = [
  "United Kingdom",
  "United States of America",
  "Canada",
  "Germany",
  "China",
  "Russia",
];

function AdminUniversitiesPage() {
  const {
    search = "",
    country = "ALL",
    featured = "ALL",
    page = 1,
  } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const [searchInput, setSearchInput] = useState(search);
  const [pendingUniversityId, setPendingUniversityId] = useState<string | null>(
    null,
  );
  const [tuitionUniversity, setTuitionUniversity] =
    useState<University | null>(null);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search.trim()) return;

    const timer = window.setTimeout(() => {
      void navigate({
        search: (prev) => ({
          ...prev,
          search: trimmed || undefined,
          page: 1,
        }),
        replace: true,
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchInput, search, navigate]);

  const featuredOnly = featured === "FEATURED";
  const universitiesQuery = useAdminUniversities({
    search,
    country,
    featured: featuredOnly,
    page,
    limit: 20,
  });
  const countriesQuery = useAdminCountries();
  const toggleFeaturedMutation = useToggleUniversityFeatured();

  const countryOptions = useMemo(() => {
    const base =
      countriesQuery.data && countriesQuery.data.length > 0
        ? countriesQuery.data
        : FALLBACK_COUNTRIES;
    const set = new Set(base);
    if (country && country !== "ALL") {
      set.add(country);
    }
    return ["ALL", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [countriesQuery.data, country]);

  const hasActiveFilters =
    Boolean(search.trim()) || country !== "ALL" || featuredOnly;

  const resetFilters = () => {
    setSearchInput("");
    void navigate({
      search: {
        page: 1,
      },
    });
  };

  const handleToggleFeatured = async (uni: University) => {
    const nextFeatured = !uni.isFeatured;
    setPendingUniversityId(uni.id);
    try {
      await toggleFeaturedMutation.mutateAsync({
        universityId: uni.id,
        isFeatured: nextFeatured,
      });
      toast.success(
        nextFeatured
          ? `${uni.name} marked as Featured.`
          : `${uni.name} removed from Featured.`,
      );
    } catch (err) {
      toast.error(
        extract_message(err, "Failed to update institution featured status"),
      );
    } finally {
      setPendingUniversityId((curr) => (curr === uni.id ? null : curr));
    }
  };

  const universities = universitiesQuery.data?.items ?? [];
  const meta = universitiesQuery.data?.meta ?? {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Universities & Featured Directory"
        description="Curate which cached institution are highlighted as Featured on the public homepage."
        actions={
          universitiesQuery.data ? (
            <Badge variant="outline" className="px-3 py-1 text-xs">
              {meta.total} {meta.total === 1 ? "institution" : "institution"}
            </Badge>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search institution by name, domain, or city..."
            className="pl-9"
          />
        </div>
        <div className="w-full lg:w-60">
          <Select
            value={country}
            onValueChange={(value) => {
              void navigate({
                search: (prev) => ({
                  ...prev,
                  country: value === "ALL" ? undefined : value,
                  page: 1,
                }),
              });
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by country" />
            </SelectTrigger>
            <SelectContent>
              {countryOptions.map((c) => (
                <SelectItem key={c} value={c}>
                  {c === "ALL" ? "All Countries" : c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 lg:justify-start">
          <Label
            htmlFor="featured-only-toggle"
            className="cursor-pointer text-sm font-medium whitespace-nowrap"
          >
            Featured only
          </Label>
          <Switch
            id="featured-only-toggle"
            checked={featuredOnly}
            onCheckedChange={(checked) => {
              void navigate({
                search: (prev) => ({
                  ...prev,
                  featured: checked ? "FEATURED" : undefined,
                  page: 1,
                }),
              });
            }}
          />
        </div>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Reset
          </Button>
        )}
      </div>

      {universitiesQuery.isLoading ? (
        <PageLoader label="Loading institution..." />
      ) : universitiesQuery.isError ? (
        <ErrorState
          title="Failed to load institution"
          error={universitiesQuery.error}
          onRetry={() => universitiesQuery.refetch()}
        />
      ) : universities.length === 0 ? (
        <EmptyState
          title="No matching institution found"
          description={
            hasActiveFilters
              ? "Try adjusting your search query, country filter, or featured toggle."
              : "No cached institution are available yet. Run Institution Sync in Settings & API Sync."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Institution</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Domain / Website</TableHead>
                <TableHead>Cached Sources</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {universities.map((uni) => {
                const isRowPending = pendingUniversityId === uni.id;
                return (
                  <TableRow key={uni.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{uni.name}</p>
                      {uni.stateProvince && (
                        <p className="text-xs text-muted-foreground">
                          {uni.stateProvince}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{uni.country}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex flex-col gap-1">
                        {uni.domain ? (
                          <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
                            <Globe className="h-3 w-3 shrink-0" />
                            {uni.domain}
                          </span>
                        ) : null}
                        {uni.website ? (
                          <a
                            href={uni.website}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                          >
                            Visit site
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : !uni.domain ? (
                          <span className="text-muted-foreground">—</span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      {uni.sources.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {uni.sources.map((src) => (
                            <Badge
                              key={src.id}
                              variant="secondary"
                              className="text-[11px]"
                            >
                              {src.provider}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={uni.isFeatured ? "warning" : "secondary"}
                        className="gap-1"
                      >
                        <Star
                          className={cn(
                            "h-3 w-3",
                            uni.isFeatured && "fill-current",
                          )}
                        />
                        {uni.isFeatured ? "Featured" : "Standard"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setTuitionUniversity(uni)}
                        >
                          <Wallet className="h-3.5 w-3.5" />
                          Tuition Fees
                        </Button>
                        <Button
                          size="sm"
                          variant={uni.isFeatured ? "outline" : "accent"}
                          disabled={isRowPending}
                          onClick={() => handleToggleFeatured(uni)}
                        >
                        {isRowPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Star
                            className={cn(
                              "h-3.5 w-3.5",
                              !uni.isFeatured && "fill-current",
                            )}
                          />
                        )}
                        {uni.isFeatured ? "Unfeature" : "Feature"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pagination meta={meta} className="px-4 pb-4" />
        </Card>
      )}

      {tuitionUniversity && (
        <TuitionFeesModal
          university={tuitionUniversity}
          onClose={() => setTuitionUniversity(null)}
        />
      )}
    </div>
  );
}
