import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { useUniversitiesPage } from "@/api/publicApi";
import { Pagination } from "@/components/data-display/Pagination";
import { ErrorState } from "@/components/layout/ErrorState";
import { PublicPageBanner } from "@/components/layout/PublicPageBanner";
import { PageLoader } from "@/components/layout/PageLoader";
import { UniversityFilters } from "./-components/UniversityFilters";
import { UniversityGrid } from "./-components/UniversityGrid";

const searchSchema = z.object({
  search: z.string().optional(),
  country: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().catch(1),
});

export const Route = createFileRoute("/_public/universities/")({
  validateSearch: (search) => searchSchema.parse(search),
  component: UniversitiesPage,
});

function UniversitiesPage() {
  const { search = "", country = "ALL", page = 1 } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const universitiesQuery = useUniversitiesPage({
    search,
    country,
    page,
    limit: 24,
  });

  const updateSearch = (next: {
    search?: string;
    country?: string;
    page?: number;
  }) => {
    navigate({
      search: (prev) => ({
        search: next.search !== undefined ? next.search : prev.search,
        country: next.country !== undefined ? next.country : prev.country,
        page: next.page ?? 1,
      }),
    });
  };

  return (
    <>
      <PublicPageBanner
        eyebrow="Global Institution Directory"
        title="Institution Directory"
        description="Explore verified universities, available study programmes, scholarships, and admission details worldwide."
        breadcrumbLabel="Universities"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <UniversityFilters
          search={search}
          country={country}
          onSearchChange={(val) => updateSearch({ search: val, page: 1 })}
          onCountryChange={(val) => updateSearch({ country: val, page: 1 })}
        />
        {universitiesQuery.isLoading ? (
          <PageLoader label="Loading institution directory..." />
        ) : universitiesQuery.isError ? (
          <ErrorState
            title="Unable to load institution directory"
            error={universitiesQuery.error}
            onRetry={() => universitiesQuery.refetch()}
          />
        ) : (
          <>
            <UniversityGrid
              universities={universitiesQuery.data?.items ?? []}
              onResetFilters={() =>
                updateSearch({ search: "", country: "ALL", page: 1 })
              }
            />
            <Pagination meta={universitiesQuery.data?.meta} />
          </>
        )}
      </div>
    </>
  );
}
