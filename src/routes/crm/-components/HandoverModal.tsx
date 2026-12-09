import { useState } from 'react'
import { ArrowRightLeft } from 'lucide-react'
import { toast } from 'sonner'
import { extract_message } from '@/api/client'
import type { Enquiry } from '@/api/types'
import { useApplicationAdmins, useTransferLead } from '@/api/crmApi'
import { useAuth } from '@/store/authStore'
import { ErrorState } from '@/components/layout/ErrorState'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FormField } from '@/components/forms/FormField'

interface HandoverModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lead: Enquiry
}

export function HandoverModal({ open, onOpenChange, lead }: HandoverModalProps) {
  const { user } = useAuth()
  const adminsQuery = useApplicationAdmins()
  const transferMutation = useTransferLead(lead.id)
  const [targetAdminId, setTargetAdminId] = useState('')
  const [notes, setNotes] = useState('')

  const admins = adminsQuery.data ?? []

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetAdminId.trim() || !notes.trim()) {
      toast.error('Provide an Application Admin ID and handover notes.')
      return
    }
    try {
      await transferMutation.mutateAsync({
        toAppAdminId: targetAdminId.trim(),
        handoverNotes: notes.trim(),
        fromRepId: user?.id ?? 'usr-rep-1',
        fromRepName: user?.name ?? 'Customer Rep',
      })
      toast.success('Qualified prospect transferred to Application Admin!')
      setTargetAdminId('')
      setNotes('')
      onOpenChange(false)
    } catch (err) {
      toast.error(extract_message(err, 'Transfer failed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Transfer Qualified Prospect</DialogTitle>
          <DialogDescription>
            Hand over {lead.fullName} ({lead.referenceNumber}) to an Application Officer. Ownership transfers once accepted.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleTransfer} className="space-y-4">
          {adminsQuery.isLoading ? (
            <FormField label="Assign Application Admin" required>
              <Input value="Loading Application Admins..." disabled readOnly />
            </FormField>
          ) : adminsQuery.isError ? (
            <div className="space-y-3">
              <ErrorState
                title="Unable to load Application Admins"
                error={adminsQuery.error}
                onRetry={() => adminsQuery.refetch()}
              />
              <FormField
                label="Application Admin User UUID"
                required
                hint="Directory unavailable; enter the target Application Admin UUID directly if known."
              >
                <Input
                  value={targetAdminId}
                  onChange={(e) => setTargetAdminId(e.target.value)}
                  placeholder="e.g. UUID from Admin User Management"
                  required
                />
              </FormField>
            </div>
          ) : admins.length > 0 ? (
            <FormField label="Assign Application Admin" required>
              <Select value={targetAdminId} onValueChange={setTargetAdminId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Application Officer" />
                </SelectTrigger>
                <SelectContent>
                  {admins.map((admin) => (
                    <SelectItem key={admin.id} value={admin.id}>
                      {admin.name} ({admin.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          ) : (
            <FormField
              label="Application Admin User UUID"
              required
              hint="No active Application Admins found in directory; enter the target Application Admin UUID directly."
            >
              <Input
                value={targetAdminId}
                onChange={(e) => setTargetAdminId(e.target.value)}
                placeholder="e.g. UUID from Admin User Management"
                required
              />
            </FormField>
          )}

          <FormField label="Mandatory Handover Notes" required>
            <Textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize academic readiness, funding status, and documents verified..."
              required
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" disabled={transferMutation.isPending}>
              <ArrowRightLeft className="h-4 w-4" />
              {transferMutation.isPending ? 'Transferring...' : 'Confirm Handover'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
