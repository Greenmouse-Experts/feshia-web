import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, Plus } from 'lucide-react'
import { toast } from 'sonner'
import {
  useAddApplicationActivity,
  useApplicationDetail,
  useUpdateApplicationStatus,
} from '@/api/applicationsApi'
import { extract_message } from '@/api/client'
import type { ActivityType, ApplicationProcessingStatus } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/applications/$id')({
  component: ApplicationDetailPage,
})

const PROCESSING_STAGES: ApplicationProcessingStatus[] = [
  'Handover Accepted',
  'Initial Consultation',
  'Documents Requested',
  'Documents Received',
  'Application Preparation',
  'Application Submitted',
  'Awaiting University Decision',
  'Offer Received',
  'Additional Requirements Pending',
  'Visa Guidance',
  'Admission Completed',
  'Not Proceeding',
  'Closed',
]

function ApplicationDetailPage() {
  const { id } = Route.useParams()
  const { user } = useAuth()
  const { data, isLoading, isError, error, refetch } = useApplicationDetail(id)
  const updateMutation = useUpdateApplicationStatus(id)

  const [status, setStatus] = useState<ApplicationProcessingStatus>('Handover Accepted')
  const [internalNotes, setInternalNotes] = useState('')
  const [studentVisibleNote, setStudentVisibleNote] = useState('')
  const [commType, setCommType] = useState<ActivityType>('EMAIL')
  const [commNotes, setCommNotes] = useState('')

  useEffect(() => {
    if (data?.application) {
      setStatus(data.application.processingStatus)
      setInternalNotes(data.application.internalNotes)
    }
  }, [data])

  const addActivityMutation = useAddApplicationActivity(id, data?.enquiry.id ?? '')

  if (isLoading) return <PageLoader label="Loading application record..." />
  if (isError || !data) {
    return (
      <ErrorState
        title="Unable to load application record"
        error={error}
        onRetry={() => refetch()}
        backTo="/applications"
        backLabel="Back to Applications"
      />
    )
  }

  const { application, enquiry, transfer, activities } = data

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateMutation.mutateAsync({
        processingStatus: status,
        internalNotes,
        studentVisibleNote,
        adminId: user?.id ?? 'usr-app-1',
        adminName: user?.name ?? 'Application Admin',
      })
      setStudentVisibleNote('')
      toast.success('Internal processing status updated')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to update status'))
    }
  }

  const handleAddComm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commNotes.trim()) return
    try {
      await addActivityMutation.mutateAsync({
        type: commType,
        notes: commNotes.trim(),
        isInternal: false,
        adminId: user?.id ?? 'usr-app-1',
        adminName: user?.name ?? 'Application Admin',
      })
      setCommNotes('')
      toast.success('Communication logged')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to log communication'))
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to="/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Applications
      </Link>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs text-muted-foreground">
            {enquiry.referenceNumber} • Owner: {application.ownerAdminName}
          </p>
          <h1 className="text-2xl font-bold">{enquiry.fullName}</h1>
          <p className="text-sm text-muted-foreground">
            {enquiry.universityName ?? enquiry.destinationCountry} — {enquiry.programmeInterest}
          </p>
        </div>
        <StatusBadge status={application.processingStatus} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Update Internal Processing Stage</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveStatus} className="space-y-4">
              <FormField label="Processing Stage (13 Stages)" required>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as ApplicationProcessingStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROCESSING_STAGES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField
                label="Internal Processing Notes"
                hint="External university submissions occur outside FESHIA."
              >
                <Textarea
                  rows={4}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                />
              </FormField>

              <FormField
                label="Student-Visible Update Note"
                hint="Optional message visible in the student's enquiry timeline."
              >
                <Textarea
                  rows={2}
                  value={studentVisibleNote}
                  onChange={(e) => setStudentVisibleNote(e.target.value)}
                  placeholder="e.g. Documents received; preparing submission..."
                />
              </FormField>

              <Button type="submit" variant="accent" className="w-full" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Progress'}
              </Button>
            </form>

            {transfer && (
              <div className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground">Handover Origin</p>
                <p>From: {transfer.fromRepName}</p>
                <p>Accepted: {formatDateTime(transfer.acceptedAt)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Full Communication & Handover History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddComm} className="space-y-3 rounded-xl border border-border bg-secondary/30 p-4">
              <Select
                value={commType}
                onValueChange={(v) => setCommType(v as ActivityType)}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="CALL">Call</SelectItem>
                  <SelectItem value="MEETING">Meeting</SelectItem>
                  <SelectItem value="NOTE">Note</SelectItem>
                </SelectContent>
              </Select>
              <Textarea
                rows={2}
                value={commNotes}
                onChange={(e) => setCommNotes(e.target.value)}
                placeholder="Log admission communication, CAS/I-20 update, or document check..."
              />
              <Button type="submit" size="sm" variant="accent" disabled={addActivityMutation.isPending}>
                <Plus className="h-3.5 w-3.5" />
                Record Communication
              </Button>
            </form>

            <div className="space-y-3">
              {activities.map((act) => (
                <div key={act.id} className="rounded-lg border border-border p-3 text-sm">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span className="font-semibold text-foreground">
                      {act.type} • {act.adminName ?? (act.adminId ? 'FESHIA Advisor' : enquiry.fullName)}
                      {act.isInternal && ' (Internal)'}
                    </span>
                    <span>{formatDateTime(act.createdAt)}</span>
                  </div>
                  <p>{act.notes}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
