import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { useAuditLogs } from '@/api/adminApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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

export const Route = createFileRoute('/admin/audit-logs')({
  component: AdminAuditLogsPage,
})

function AdminAuditLogsPage() {
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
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
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search action or entity..."
                className="pl-9"
              />
            </div>
            <div className="w-48">
              <Select
                value={roleFilter}
                onValueChange={(v) => {
                  setRoleFilter(v)
                  setPage(1)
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
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
