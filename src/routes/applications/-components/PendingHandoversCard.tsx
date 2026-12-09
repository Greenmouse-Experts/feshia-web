import { Check } from 'lucide-react'
import { toast } from 'sonner'
import type { Enquiry, ProspectTransfer } from '@/api/types'
import { useAcceptHandover } from '@/api/applicationsApi'
import { extract_message } from '@/api/client'
import { useAuth } from '@/store/authStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDateTime } from '@/lib/utils'

interface PendingHandoversCardProps {
  items: { transfer: ProspectTransfer; enquiry: Enquiry }[]
}

export function PendingHandoversCard({ items }: PendingHandoversCardProps) {
  const { user } = useAuth()
  const acceptMutation = useAcceptHandover()

  if (items.length === 0) return null

  const handleAccept = async (transferId: string) => {
    try {
      await acceptMutation.mutateAsync({
        transferId,
        adminId: user?.id ?? 'usr-app-1',
        adminName: user?.name ?? 'Application Admin',
      })
      toast.success('Handover accepted! You are now the primary owner.')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to accept handover'))
    }
  }

  return (
    <Card className="border-amber-200 bg-amber-50/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          Pending Prospect Handovers
          <Badge variant="warning">{items.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map(({ transfer, enquiry }) => (
          <div
            key={transfer.id}
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-muted-foreground">
                  {enquiry.referenceNumber}
                </span>
                <span className="font-semibold text-sm">{enquiry.fullName}</span>
                <Badge variant="outline">{enquiry.destinationCountry}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {enquiry.universityName ?? 'Undecided'} • {enquiry.programmeInterest}
              </p>
              <p className="text-xs text-foreground">
                <span className="font-medium">Handover Notes ({transfer.fromRepName}):</span>{' '}
                {transfer.handoverNotes}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Transferred {formatDateTime(transfer.createdAt)}
              </p>
            </div>
            <Button
              size="sm"
              variant="accent"
              disabled={acceptMutation.isPending}
              onClick={() => handleAccept(transfer.id)}
            >
              <Check className="h-4 w-4" />
              Accept Ownership
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
