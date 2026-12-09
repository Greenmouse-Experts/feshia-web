import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { z } from 'zod'
import { useAuditLogs } from '@/api/adminApi'
import { Pagination } from '@/components/data-display/Pagination'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime } from '@/lib/utils'

const searchSchema = z.object({
  role: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().catch(1),
})

export const Route = createFileRoute('/admin/audit-logs')({
  validateSearch: (search) => searchSchema.parse(search),
  component: AdminAuditLogsPage,
})

function AdminAuditLogsPage() {
  const { role: roleFilter = 'ALL', search = '', page = 1 } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const { data, isLoading, isError, error, refetch } = useAuditLogs(roleFilter, page, search)

  if (isLoading) return <PageLoader label="Loading audit logs..." />
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Immutable Audit Logs"
          description="Track lead transfers, handover acceptances, account links, and administrative actions."
        />
        <ErrorState
          title="Failed to load audit logs"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const logs = data?.items ?? []
  const meta = data?.meta ?? { total: 0, page: 1, limit: 25, totalPages: 1 }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Immutable Audit Logs"
        description="Track lead transfers, handover acceptances, account links, and administrative actions."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  navigate({
                    search: (prev) => ({
                      ...prev,
                      search: e.target.value,
                      page: 1,
                    }),
                  })
                }}
                placeholder="Search action or entity..."
                className="pl-9"
              />
            </div>
            <div className="w-48">
              <Select
                value={roleFilter}
                onValueChange={(v) => {
                  navigate({
                    search: (prev) => ({
                      ...prev,
                      role: v,
                      page: 1,
                    }),
                  })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Roles</SelectItem>
                  <SelectItem value="CUSTOMER_REP">Customer Rep</SelectItem>
                  <SelectItem value="APPLICATION_ADMIN">Application Admin</SelectItem>
                  <SelectItem value="ARTICLE_ADMIN">Article Admin</SelectItem>
                  <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                  <SelectItem value="REGISTERED_STUDENT">Student</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        }
      />

      {logs.length === 0 ? (
        <EmptyState
          title="No audit logs yet"
          description="Administrative actions, user updates, and lead transfers will appear here."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(log.createdAt)}
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{log.actorName}</p>
                    <Badge variant="outline" className="text-[10px]">
                      {log.actorRole}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-accent">
                    {log.action}
                  </TableCell>
                  <TableCell className="text-xs">
                    {log.entityType}: <span className="font-mono">{log.entityId}</span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {Object.entries(log.metadata ?? {})
                      .map(([k, v]) => `${k}: ${String(v)}`)
                      .join(' • ') || '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination meta={meta} className="px-4 pb-4" />
        </Card>
      )}
    </div>
  )
}
