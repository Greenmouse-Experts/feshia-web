import { useState } from 'react'
import { ArrowRightLeft } from 'lucide-react'
import { toast } from 'sonner'
import type { Enquiry } from '@/api/types'
import { useApplicationAdmins, useTransferLead } from '@/api/crmApi'
import { useAuth } from '@/store/authStore'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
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

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetAdminId || !notes.trim()) {
      toast.error('Select an Application Admin and provide handover notes.')
      return
    }
    try {
      await transferMutation.mutateAsync({
        toAppAdminId: targetAdminId,
        handoverNotes: notes.trim(),
        fromRepId: user?.id ?? 'usr-rep-1',
        fromRepName: user?.name ?? 'Customer Rep',
      })
      toast.success('Qualified prospect transferred to Application Admin!')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Transfer failed')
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
          <FormField label="Assign Application Admin" required>
            <Select value={targetAdminId} onValueChange={setTargetAdminId}>
              <SelectTrigger>
                <SelectValue placeholder="Select Application Officer" />
              </SelectTrigger>
              <SelectContent>
                {(adminsQuery.data ?? []).map((admin) => (
                  <SelectItem key={admin.id} value={admin.id}>
                    {admin.name} ({admin.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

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
