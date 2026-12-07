import { createFileRoute } from '@tanstack/react-router'
import { useApplicationsList, useApplicationsStats } from '@/api/applicationsApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Administration"
        description="Accept qualified prospect handovers and manually track off-platform university application stages."
      />
      {statsQuery.data && <ApplicationStats stats={statsQuery.data} />}
      <PendingHandoversCard items={listQuery.data?.pendingTransfers ?? []} />
      <ApplicationTable records={listQuery.data?.records ?? []} />
    </div>
  )
}
