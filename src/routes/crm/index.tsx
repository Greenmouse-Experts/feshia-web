import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { useCrmLeads, useCrmStats } from '@/api/crmApi'
import { Pagination } from '@/components/data-display/Pagination'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { LeadStats } from './-components/LeadStats'
import { LeadFilters } from './-components/LeadFilters'
import { LeadTable } from './-components/LeadTable'

const searchSchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  source: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().catch(1),
})

export const Route = createFileRoute('/crm/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: CrmDashboardPage,
})

function CrmDashboardPage() {
  const { search = '', status = 'ALL', source = 'ALL', page = 1 } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const statsQuery = useCrmStats()
  const leadsQuery = useCrmLeads({ search, status, source, page, limit: 20 })

  if (statsQuery.isLoading || leadsQuery.isLoading) {
    return <PageLoader label="Loading Customer Rep workspace..." />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Representative Lead Queue"
        description="Accept ownership of unclaimed enquiries, engage prospective students, send branded registration invitations, and hand over to Application Admins."
      />
      {statsQuery.isError ? (
        <ErrorState
          title="Unable to load lead statistics"
          error={statsQuery.error}
          onRetry={() => statsQuery.refetch()}
        />
      ) : (
        statsQuery.data && <LeadStats stats={statsQuery.data} />
      )}
      <LeadFilters
        search={search}
        status={status}
        source={source}
        onChange={(next) =>
          navigate({
            search: (prev) => ({
              search: next.search ?? prev.search,
              status: next.status ?? prev.status,
              source: next.source ?? prev.source,
              page: 1,
            }),
          })
        }
      />
      {leadsQuery.isError ? (
        <ErrorState
          title="Unable to load leads"
          error={leadsQuery.error}
          onRetry={() => leadsQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <LeadTable leads={leadsQuery.data?.items ?? []} />
          <Pagination meta={leadsQuery.data?.meta} />
        </div>
      )}
    </div>
  )
}
