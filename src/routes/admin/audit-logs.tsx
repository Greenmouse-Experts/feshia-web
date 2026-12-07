import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useAuditLogs } from '@/api/adminApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
  const { data: logs, isLoading } = useAuditLogs(roleFilter)

  if (isLoading) return <PageLoader label="Loading audit logs..." />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Immutable Audit Logs"
        description="Track lead transfers, handover acceptances, account links, and administrative actions."
        actions={
          <div className="w-56">
            <Select value={roleFilter} onValueChange={setRoleFilter}>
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
        }
      />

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
            {(logs ?? []).map((log) => (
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
                  {Object.entries(log.metadata)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' • ')}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
