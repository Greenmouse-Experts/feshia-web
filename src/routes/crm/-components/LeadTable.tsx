import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useClaimLead } from '@/api/crmApi'
import { extract_message } from '@/api/client'
import type { Enquiry } from '@/api/types'
import { useAuth } from '@/store/authStore'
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
  const { user } = useAuth()
  const claimMutation = useClaimLead()
  const [claimingId, setClaimingId] = useState<string | null>(null)

  const handleClaim = async (lead: Enquiry) => {
    setClaimingId(lead.id)
    try {
      await claimMutation.mutateAsync(lead.id)
      toast.success(`Ownership accepted for ${lead.fullName} (${lead.referenceNumber})`)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to accept ownership'))
    } finally {
      setClaimingId(null)
    }
  }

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
            <TableHead>Ownership</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => {
            const isClaimed = Boolean(lead.isClaimed || lead.assignedRepId)
            const isOwnedByMe = Boolean(user?.id && lead.assignedRepId === user.id)
            const isClaimingThis = claimingId === lead.id && claimMutation.isPending
            return (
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
                <TableCell>
                  {!isClaimed ? (
                    <Badge variant="warning">Unclaimed</Badge>
                  ) : isOwnedByMe ? (
                    <Badge variant="success">Claimed by you</Badge>
                  ) : (
                    <Badge variant="secondary">
                      {lead.assignedRepName ?? 'Assigned Rep'}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDate(lead.createdAt)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    {!isClaimed ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isClaimingThis || claimMutation.isPending}
                        onClick={() => handleClaim(lead)}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        {isClaimingThis ? 'Accepting...' : 'Accept Ownership'}
                      </Button>
                    ) : (
                      <Button asChild size="sm" variant="accent">
                        <Link to="/crm/leads/$id" params={{ id: lead.id }}>
                          Manage
                        </Link>
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Card>
  )
}
