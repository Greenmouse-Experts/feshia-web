import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { CalendarPlus } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/store/authStore'
import { extract_message } from '@/api/client'
import {
  useAppointmentSlots,
  useBookAppointment,
  useCancelAppointment,
  useStudentAppointments,
} from '@/api/studentApi'
import type { Appointment } from '@/api/types'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { EmptyState } from '@/components/layout/EmptyState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/student/appointments')({
  component: StudentAppointmentsPage,
})

function StudentAppointmentsPage() {
  const { user } = useAuth()
  const [selectedDate, setSelectedDate] = useState(
    () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  )
  const appointmentsQuery = useStudentAppointments(user?.id ?? '')
  const slotsQuery = useAppointmentSlots(selectedDate)
  const bookMutation = useBookAppointment(user?.id ?? '', user?.name ?? '')
  const cancelMutation = useCancelAppointment(user?.id ?? '')

  const [selectedSlot, setSelectedSlot] = useState('')
  const [type, setType] = useState<Appointment['type']>('Initial Consultation')
  const [notes, setNotes] = useState('')

  if (appointmentsQuery.isLoading) {
    return <PageLoader label="Loading appointments..." />
  }

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSlot) {
      toast.error('Please select an available date & time slot')
      return
    }
    try {
      await bookMutation.mutateAsync({ scheduledAt: selectedSlot, type, notes })
      setSelectedSlot('')
      setNotes('')
      toast.success('Appointment booked! Awaiting advisor confirmation.')
    } catch (err) {
      toast.error(extract_message(err, 'Booking failed'))
    }
  }

  const handleCancel = async (appointmentId: string) => {
    try {
      await cancelMutation.mutateAsync(appointmentId)
      toast.success('Appointment cancelled')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to cancel appointment'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultation Appointments"
        description="Schedule 1-on-1 advisory sessions with FESHIA consultants using available calendar slots."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarPlus className="h-5 w-5 text-accent" />
              Book New Appointment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBook} className="space-y-4">
              <FormField label="Consultation Type" required>
                <Select
                  value={type}
                  onValueChange={(v) => setType(v as Appointment['type'])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Initial Consultation">Initial Consultation</SelectItem>
                    <SelectItem value="University Selection">University Selection</SelectItem>
                    <SelectItem value="Document Review">Document Review</SelectItem>
                    <SelectItem value="Visa Guidance">Visa Guidance</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>

              <FormField label="Preferred Date" required>
                <Input
                  type="date"
                  value={selectedDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => {
                    setSelectedDate(e.target.value)
                    setSelectedSlot('')
                  }}
                />
              </FormField>

              <FormField label="Available Slots" required>
                {slotsQuery.isError ? (
                  <ErrorState
                    title="Unable to load slots"
                    error={slotsQuery.error}
                    onRetry={() => slotsQuery.refetch()}
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {slotsQuery.isLoading ? (
                      <p className="col-span-2 text-xs text-muted-foreground">Loading slots...</p>
                    ) : (slotsQuery.data ?? []).length === 0 ? (
                      <p className="col-span-2 text-xs text-muted-foreground">
                        No available consultation slots for {selectedDate}.
                      </p>
                    ) : (
                      (slotsQuery.data ?? []).map((slot) => (
                        <button
                          key={slot.iso}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedSlot(slot.iso)}
                          className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                            !slot.available
                              ? 'cursor-not-allowed border-border bg-secondary/60 text-muted-foreground line-through'
                              : selectedSlot === slot.iso
                                ? 'border-accent bg-accent/10 font-semibold text-accent'
                                : 'border-border hover:bg-secondary cursor-pointer'
                          }`}
                        >
                          {formatDateTime(slot.iso)}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </FormField>

              <FormField label="Consultation Notes">
                <Textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share topics you would like to cover..."
                />
              </FormField>

              <Button type="submit" variant="accent" className="w-full" disabled={bookMutation.isPending}>
                {bookMutation.isPending ? 'Booking...' : 'Confirm Booking'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your Scheduled Appointments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointmentsQuery.isError ? (
              <ErrorState
                title="Unable to load appointments"
                error={appointmentsQuery.error}
                onRetry={() => appointmentsQuery.refetch()}
              />
            ) : (appointmentsQuery.data ?? []).length === 0 ? (
              <EmptyState
                title="No appointments scheduled"
                description="Select a date and available slot on the left to book a consultation."
              />
            ) : (
              (appointmentsQuery.data ?? []).map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-xl border border-border p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm">{apt.type}</p>
                    <StatusBadge status={apt.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(apt.scheduledAt)} • Advisor: {apt.adminName ?? 'Unassigned'}
                  </p>
                  {apt.notes && <p className="text-xs text-foreground">{apt.notes}</p>}
                  {apt.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCancel(apt.id)}
                      disabled={cancelMutation.isPending}
                    >
                      Cancel Appointment
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
