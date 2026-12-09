import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { CalendarClock, CheckCircle2, Search, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { extract_message } from '@/api/client'
import {
  useApplicationAdmins,
  useCrmAppointments,
  useUpdateCrmAppointment,
} from '@/api/crmApi'
import type { Appointment, AppointmentStatus } from '@/api/types'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FormField } from '@/components/forms/FormField'
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/crm/appointments')({
  component: CrmAppointmentsPage,
})

const APPOINTMENT_STATUSES: Array<'ALL' | AppointmentStatus> = [
  'ALL',
  'PENDING',
  'CONFIRMED',
  'RESCHEDULED',
  'CANCELLED',
]

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function CrmAppointmentsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | AppointmentStatus>('ALL')
  const [page, setPage] = useState(1)

  const appointmentsQuery = useCrmAppointments({
    page,
    limit: 20,
    search,
    status: statusFilter,
  })
  const adminsQuery = useApplicationAdmins()
  const updateMutation = useUpdateCrmAppointment()

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null)
  const [scheduledLocal, setScheduledLocal] = useState('')
  const [assignedAdminId, setAssignedAdminId] = useState('')
  const [notes, setNotes] = useState('')

  if (appointmentsQuery.isLoading) {
    return <PageLoader label="Loading consultation appointments..." />
  }

  const appointments = appointmentsQuery.data?.items ?? []
  const meta = appointmentsQuery.data?.meta ?? {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  }
  const admins = adminsQuery.data ?? []

  const openReschedule = (apt: Appointment) => {
    setRescheduleTarget(apt)
    setScheduledLocal(toDatetimeLocalValue(apt.scheduledAt))
    setAssignedAdminId(apt.adminId ?? 'UNASSIGNED')
    setNotes(apt.notes ?? '')
  }

  const handleQuickStatus = async (apt: Appointment, nextStatus: 'CONFIRMED' | 'CANCELLED') => {
    try {
      await updateMutation.mutateAsync({
        appointmentId: apt.id,
        status: nextStatus,
      })
      toast.success(
        nextStatus === 'CONFIRMED'
          ? `Appointment for ${apt.studentName} confirmed.`
          : `Appointment for ${apt.studentName} cancelled.`,
      )
    } catch (err) {
      toast.error(extract_message(err, 'Failed to update appointment'))
    }
  }

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rescheduleTarget) return
    const parsedDate = new Date(scheduledLocal)
    if (!scheduledLocal || Number.isNaN(parsedDate.getTime())) {
      toast.error('Please enter a valid date and time.')
      return
    }
    try {
      await updateMutation.mutateAsync({
        appointmentId: rescheduleTarget.id,
        status: 'RESCHEDULED',
        scheduledAt: parsedDate.toISOString(),
        adminId: assignedAdminId && assignedAdminId !== 'UNASSIGNED' ? assignedAdminId : undefined,
        notes: notes.trim(),
      })
      toast.success('Appointment rescheduled!')
      setRescheduleTarget(null)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to reschedule appointment'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultation Appointments"
        description="Review student consultation requests, confirm slots, reschedule meetings, or assign advisors."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search by student, advisor, type, or notes..."
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-52">
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v as 'ALL' | AppointmentStatus)
              setPage(1)
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              {APPOINTMENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === 'ALL' ? 'All Statuses' : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {appointmentsQuery.isError ? (
        <ErrorState
          title="Unable to load appointments"
          error={appointmentsQuery.error}
          onRetry={() => appointmentsQuery.refetch()}
        />
      ) : appointments.length === 0 ? (
        <EmptyState
          title="No appointments found"
          description="Student consultation bookings will appear here once scheduled or matching your filters."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Consultation Type</TableHead>
                <TableHead>Scheduled At</TableHead>
                <TableHead>Advisor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.map((apt) => {
                const isCancelled = apt.status === 'CANCELLED'
                const isConfirmed = apt.status === 'CONFIRMED'
                return (
                  <TableRow key={apt.id}>
                    <TableCell>
                      <p className="font-medium text-sm">{apt.studentName}</p>
                      {apt.student?.email && (
                        <p className="text-xs text-muted-foreground">{apt.student.email}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{apt.type}</TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(apt.scheduledAt)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {apt.adminName ?? 'Unassigned'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={apt.status} />
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {apt.notes || '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isCancelled || isConfirmed || updateMutation.isPending}
                          onClick={() => handleQuickStatus(apt, 'CONFIRMED')}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Confirm
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isCancelled || updateMutation.isPending}
                          onClick={() => openReschedule(apt)}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isCancelled || updateMutation.isPending}
                          onClick={() => handleQuickStatus(apt, 'CANCELLED')}
                        >
                          <XCircle className="h-3.5 w-3.5 text-destructive" />
                          Cancel
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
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

      <Dialog
        open={Boolean(rescheduleTarget)}
        onOpenChange={(open) => {
          if (!open) setRescheduleTarget(null)
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Update the consultation date, assigned advisor, or notes for{' '}
              {rescheduleTarget?.studentName}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRescheduleSubmit} className="space-y-4">
            <FormField label="New Date & Time" required>
              <Input
                type="datetime-local"
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                required
              />
            </FormField>

            {adminsQuery.isLoading ? (
              <FormField label="Assign Advisor (Optional)">
                <Input value="Loading advisors..." disabled readOnly />
              </FormField>
            ) : adminsQuery.isError ? (
              <ErrorState
                title="Unable to load advisors"
                error={adminsQuery.error}
                onRetry={() => adminsQuery.refetch()}
              />
            ) : (
              admins.length > 0 && (
                <FormField label="Assign Advisor (Optional)">
                  <Select value={assignedAdminId} onValueChange={setAssignedAdminId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Keep unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                      {admins.map((admin) => (
                        <SelectItem key={admin.id} value={admin.id}>
                          {admin.name} ({admin.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              )
            )}

            <FormField label="Notes">
              <Textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Reason for rescheduling or meeting instructions..."
              />
            </FormField>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRescheduleTarget(null)}
              >
                Close
              </Button>
              <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Reschedule'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
