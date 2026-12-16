import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  useApplicationsList,
  useApplicationsStats,
} from "@/api/applicationsApi";
import { Pagination } from "@/components/data-display/Pagination";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageLoader } from "@/components/layout/PageLoader";
import { ErrorState } from "@/components/layout/ErrorState";
import { ApplicationStats } from "./-components/ApplicationStats";
import { PendingHandoversCard } from "./-components/PendingHandoversCard";
import { ApplicationTable } from "./-components/ApplicationTable";

const searchSchema = z.object({
  page: z.coerce.number().int().min(1).optional().catch(1),
});

export const Route = createFileRoute("/applications/")({
  validateSearch: (search) => searchSchema.parse(search),
  component: ApplicationsDashboardPage,
});

function ApplicationsDashboardPage() {
  const { page = 1 } = Route.useSearch();
  const statsQuery = useApplicationsStats();
  const listQuery = useApplicationsList({ page, limit: 20 });

  if (statsQuery.isLoading || listQuery.isLoading) {
    return <PageLoader label="Loading Application Admin workspace..." />;
  }

  if (statsQuery.isError && listQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Application Administration"
          description="Accept qualified prospect handovers and manually track off-platform institution application stages."
        />
        <ErrorState
          title="Failed to load applications workspace"
          error={listQuery.error ?? statsQuery.error}
          onRetry={() => {
            statsQuery.refetch();
            listQuery.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Administration"
        description="Accept qualified prospect handovers and manually track off-platform institution application stages."
      />
      {statsQuery.isError ? (
        <ErrorState
          title="Failed to load application stats"
          error={statsQuery.error}
          onRetry={() => statsQuery.refetch()}
        />
      ) : (
        statsQuery.data && <ApplicationStats stats={statsQuery.data} />
      )}
      {listQuery.isError ? (
        <ErrorState
          title="Failed to load applications"
          error={listQuery.error}
          onRetry={() => listQuery.refetch()}
        />
      ) : (
        <>
          <PendingHandoversCard
            items={listQuery.data?.pendingTransfers ?? []}
          />
          <div className="space-y-4">
            <ApplicationTable records={listQuery.data?.records ?? []} />
            <Pagination meta={listQuery.data?.meta} />
          </div>
        </>
      )}
    </div>
  );
}
