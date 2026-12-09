import { createFileRoute } from '@tanstack/react-router'
import { useApplicationsList, useApplicationsStats } from '@/api/applicationsApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { ApplicationStats } from './-components/ApplicationStats'
import { PendingHandoversCard } from './-components/PendingHandoversCard'
import { ApplicationTable } from './-components/ApplicationTable'

export const Route = createFileRoute('/applications/')({
  component: ApplicationsDashboardPage,
})

function ApplicationsDashboardPage() {
  const statsQuery = useApplicationsStats()
  const listQuery = useApplicationsList()

  if (statsQuery.isLoading || listQuery.isLoading) {
    return <PageLoader label="Loading Application Admin workspace..." />
  }

  if (statsQuery.isError && listQuery.isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Application Administration"
          description="Accept qualified prospect handovers and manually track off-platform university application stages."
        />
        <ErrorState
          title="Failed to load applications workspace"
          error={listQuery.error ?? statsQuery.error}
          onRetry={() => {
            statsQuery.refetch()
            listQuery.refetch()
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Administration"
        description="Accept qualified prospect handovers and manually track off-platform university application stages."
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
          <PendingHandoversCard items={listQuery.data?.pendingTransfers ?? []} />
          <ApplicationTable records={listQuery.data?.records ?? []} />
        </>
      )}
    </div>
  )
}
