import { Link } from '@tanstack/react-router'
import type { Enquiry } from '@/api/types'
import { EmptyState } from '@/components/layout/EmptyState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

export function LeadTable({ leads }: { leads: Enquiry[] }) {
  if (leads.length === 0) {
    return (
      <EmptyState
        title="No matching leads"
        description="Adjust your search query or filters to view prospective student enquiries."
      />
    )
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Reference</TableHead>
            <TableHead>Prospect</TableHead>
            <TableHead>Destination / Uni</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Lead Status</TableHead>
            <TableHead>Registration</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => (
            <TableRow key={lead.id}>
              <TableCell className="font-mono text-xs font-semibold">
                {lead.referenceNumber}
              </TableCell>
              <TableCell>
                <p className="font-medium text-sm">{lead.fullName}</p>
                <p className="text-xs text-muted-foreground">{lead.email}</p>
              </TableCell>
              <TableCell>
                <p className="text-sm">{lead.universityName ?? lead.destinationCountry}</p>
                <p className="text-xs text-muted-foreground">{lead.programmeInterest}</p>
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="text-[11px]">
                  {lead.source}
                </Badge>
              </TableCell>
              <TableCell>
                <StatusBadge status={lead.leadStatus} />
              </TableCell>
              <TableCell>
                <StatusBadge status={lead.registrationStatus} />
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDate(lead.createdAt)}
              </TableCell>
              <TableCell className="text-right">
                <Button asChild size="sm" variant="accent">
                  <Link to="/crm/leads/$id" params={{ id: lead.id }}>
                    Manage
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
