import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, ArrowRightLeft, CreditCard, Download, Mail, Paperclip, Plus, RefreshCw, UserCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { extract_message } from '@/api/client'
import { useUploadMedia } from '@/api/uploadsApi'
import {
  useAddLeadActivity,
  useClaimLead,
  useCrmLeadDetail,
  useRegenerateInvitation,
  useRequestLeadPayment,
  useUpdateLeadStatus,
} from '@/api/crmApi'
import type { ActivityType, LeadStatus } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { downloadAdminPaymentReceipt } from '@/api/adminApi'
import { isPaymentPaid } from '@/lib/paystack'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { EmailComposerModal } from '../-components/EmailComposerModal'
import { HandoverModal } from '../-components/HandoverModal'

export const Route = createFileRoute('/crm/leads/$id')({
  component: CrmLeadDetailPage,
})

const STATUS_OPTIONS: LeadStatus[] = [
  'New Lead',
  'Contact Attempted',
  'Contacted',
  'Awaiting Response',
  'Follow-up Required',
  'Interested',
  'Qualified',
  'Not Interested',
  'Closed',
]

function CrmLeadDetailPage() {
  const { id } = Route.useParams()
  const { user } = useAuth()
  const leadQuery = useCrmLeadDetail(id)
  const claimMutation = useClaimLead()
  const updateStatusMutation = useUpdateLeadStatus(id)
  const addActivityMutation = useAddLeadActivity(id)
  const regenMutation = useRegenerateInvitation(id)
  const requestPaymentMutation = useRequestLeadPayment(id)

  const [emailOpen, setEmailOpen] = useState(false)
  const [handoverOpen, setHandoverOpen] = useState(false)
  const [activityType, setActivityType] = useState<ActivityType>('CALL')
  const [activityNote, setActivityNote] = useState('')
  const [isInternal, setIsInternal] = useState(true)
  const [activityFiles, setActivityFiles] = useState<File[]>([])
  const [downloadingReceipt, setDownloadingReceipt] = useState(false)
  const uploadMedia = useUploadMedia()

  if (leadQuery.isLoading) return <PageLoader label="Loading prospect profile..." />
  if (leadQuery.isError || !leadQuery.data) {
    return (
      <ErrorState
        title="Unable to load prospect"
        error={leadQuery.error}
        onRetry={() => leadQuery.refetch()}
        backTo="/crm"
        backLabel="Back to Lead Queue"
      />
    )
  }

  const { lead, activities, emails, invitation, transfer } = leadQuery.data
  const isTransferred = lead.leadStatus === 'Transferred'
  const isClaimed = Boolean(lead.isClaimed || lead.assignedRepId)
  const isOwnedByMe = Boolean(user?.id && lead.assignedRepId === user.id)

  const handleClaimOwnership = async () => {
    try {
      await claimMutation.mutateAsync(lead.id)
      toast.success('Lead ownership accepted! It is now hidden from other Customer Reps.')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to accept ownership'))
    }
  }

  const handleStatusChange = async (nextStatus: LeadStatus) => {
    try {
      await updateStatusMutation.mutateAsync({
        leadStatus: nextStatus,
        adminId: user?.id ?? 'usr-rep-1',
        adminName: user?.name ?? 'Customer Rep',
      })
      toast.success(`Status updated to ${nextStatus}`)
    } catch (err) {
      toast.error(extract_message(err, 'Status update failed'))
    }
  }

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activityNote.trim()) return
    try {
      const attachments =
        activityFiles.length > 0
          ? (
              await uploadMedia.uploadFiles(activityFiles, {
                folder: 'documents',
                resourceType: 'auto',
              })
            ).map((r, i) => ({
              url: r.secure_url,
              name: activityFiles[i]?.name ?? r.original_filename ?? 'attachment',
              mimeType: activityFiles[i]?.type || undefined,
              size: r.bytes ?? activityFiles[i]?.size,
            }))
          : undefined
      await addActivityMutation.mutateAsync({
        type: activityType,
        notes: activityNote.trim(),
        isInternal,
        attachments,
        adminId: user?.id ?? 'usr-rep-1',
        adminName: user?.name ?? 'Customer Rep',
      })
      setActivityNote('')
      setActivityFiles([])
      toast.success('Activity logged')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to log activity'))
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to="/crm"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Lead Queue
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-xs text-muted-foreground">
              {lead.referenceNumber} • Source: {lead.source}
            </p>
            {!isClaimed ? (
              <Badge variant="warning">Unclaimed</Badge>
            ) : isOwnedByMe ? (
              <Badge variant="success">Claimed by you</Badge>
            ) : (
              <Badge variant="secondary">
                Claimed • {lead.assignedRepName ?? 'Assigned Rep'}
              </Badge>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold">{lead.fullName}</h1>
          <p className="text-sm text-muted-foreground">
            {lead.email} • {lead.countryCode} {lead.phone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isClaimed && (
            <Button
              variant="accent"
              disabled={claimMutation.isPending}
              onClick={handleClaimOwnership}
            >
              <UserCheck className="h-4 w-4" />
              {claimMutation.isPending ? 'Accepting...' : 'Accept Ownership'}
            </Button>
          )}
          <Button variant="outline" onClick={() => setEmailOpen(true)}>
            <Mail className="h-4 w-4" />
            Send Email + Invite Link
          </Button>
           {lead.leadStatus === 'Qualified' && lead.payment?.status !== 'PAID' && !isTransferred && (
            <Button
              variant="outline"
              disabled={requestPaymentMutation.isPending}
              onClick={async () => {
                try {
                  await requestPaymentMutation.mutateAsync(undefined)
                  toast.success('Application payment request sent to student.')
                } catch (err) {
                  toast.error(extract_message(err, 'Failed to request payment'))
                }
              }}
            >
              <CreditCard className="h-4 w-4" />
              {requestPaymentMutation.isPending ? 'Requesting...' : 'Request Payment'}
            </Button>
          )}
          <Button
            variant="accent"
            disabled={lead.leadStatus !== 'Qualified' || isTransferred}
            onClick={() => setHandoverOpen(true)}
            title={
              lead.leadStatus !== 'Qualified'
                ? 'Qualify prospect before transferring'
                : 'Transfer to Application Admin'
            }
          >
            <ArrowRightLeft className="h-4 w-4" />
            Transfer to App Admin
          </Button>
        </div>
      </div>

      {!isClaimed && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">Unclaimed Enquiry</p>
            <p className="text-xs text-amber-900">
              Accept ownership before contacting this student. Once claimed, it disappears from other Customer Reps to prevent duplicate outreach while Super Admins retain visibility.
            </p>
          </div>
          <Button
            size="sm"
            variant="accent"
            className="shrink-0"
            disabled={claimMutation.isPending}
            onClick={handleClaimOwnership}
          >
            <UserCheck className="h-4 w-4" />
            {claimMutation.isPending ? 'Accepting...' : 'Accept Ownership'}
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Enquiry & Academic Interest</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">University</p>
                <p className="font-medium">{lead.universityName ?? 'Undecided'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Destination</p>
                <p className="font-medium">{lead.destinationCountry}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Programme & Level</p>
                <p className="font-medium">
                  {lead.programmeInterest} ({lead.studyLevel})
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Target Intake</p>
                <p className="font-medium">{lead.intake ?? 'Unavailable'}</p>
              </div>
              <div className="sm:col-span-2 border-t border-border pt-3">
                <p className="text-xs text-muted-foreground mb-1">Original Message</p>
                <p className="text-foreground">{lead.message}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Communication & Activity History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isTransferred && (
                <form onSubmit={handleAddActivity} className="space-y-3 rounded-xl border border-border bg-secondary/30 p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Select
                      value={activityType}
                      onValueChange={(v) => setActivityType(v as ActivityType)}
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CALL">Call</SelectItem>
                        <SelectItem value="MEETING">Meeting</SelectItem>
                        <SelectItem value="NOTE">Internal Note</SelectItem>
                      </SelectContent>
                    </Select>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Checkbox
                        checked={isInternal}
                        onCheckedChange={(c) => setIsInternal(c === true)}
                      />
                      Internal only (hidden from student)
                    </label>
                  </div>
                  <Textarea
                    rows={2}
                    value={activityNote}
                    onChange={(e) => setActivityNote(e.target.value)}
                    placeholder="Record call outcome, meeting notes, or qualification details..."
                  />
                  <div className="space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
                      <Paperclip className="h-3.5 w-3.5" />
                      Attach files
                      <input
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          setActivityFiles(Array.from(e.target.files ?? []))
                          e.target.value = ''
                        }}
                      />
                    </label>
                    {activityFiles.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {activityFiles.map((f, i) => (
                          <span
                            key={`${f.name}-${i}`}
                            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs"
                          >
                            {f.name}
                            <button
                              type="button"
                              onClick={() =>
                                setActivityFiles((prev) => prev.filter((_, j) => j !== i))
                              }
                              aria-label={`Remove ${f.name}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button type="submit" size="sm" variant="accent" disabled={addActivityMutation.isPending || uploadMedia.isPending}>
                    <Plus className="h-3.5 w-3.5" />
                    {uploadMedia.isPending ? 'Uploading...' : 'Log Activity'}
                  </Button>
                </form>
              )}

              <div className="space-y-3">
                {activities.map((act) => (
                  <div key={act.id} className="rounded-lg border border-border p-3 text-sm">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span className="font-semibold text-foreground">
                        {act.type} • {act.adminName ?? 'Student'}
                        {act.isInternal && ' (Internal)'}
                      </span>
                      <span>{formatDateTime(act.createdAt)}</span>
                    </div>
                    <p>{act.notes}</p>
                    {act.attachments && act.attachments.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {act.attachments.map((att, i) => (
                          <a
                            key={`${att.url}-${i}`}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium hover:bg-secondary/80"
                          >
                            <Paperclip className="h-3 w-3" />
                            {att.name}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Lead Status & Qualification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Owner</span>
                {!isClaimed ? (
                  <Badge variant="warning">Unclaimed</Badge>
                ) : (
                  <span className="text-xs font-medium text-foreground">
                    {isOwnedByMe ? 'You' : (lead.assignedRepName ?? 'Assigned Rep')}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Current Status</span>
                <StatusBadge status={lead.leadStatus} />
              </div>
              {!isTransferred ? (
                <Select
                  value={lead.leadStatus}
                  onValueChange={(v) => handleStatusChange(v as LeadStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
                  Transferred to Application Admin ({transfer?.toAppAdminName}). Edit rights are locked for Customer Rep.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Student Registration Tracking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Status</span>
                <StatusBadge status={lead.registrationStatus} />
              </div>
              {invitation && (
                <div className="rounded-lg bg-secondary/50 p-3 text-xs space-y-1">
                  {invitation.token ? (
                    <p>
                      Token: <span className="font-mono break-all">{invitation.token}</span>
                    </p>
                  ) : (
                    <p>
                      Invitation Status: <span className="font-semibold">{invitation.status}</span>
                    </p>
                  )}
                  <p className="text-muted-foreground">
                    Expires: {formatDateTime(invitation.expiresAt)}
                  </p>
                </div>
              )}
              {lead.registrationStatus !== 'Registered' && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    try {
                      await regenMutation.mutateAsync()
                      toast.success('New single-use registration invitation generated')
                    } catch (err) {
                      toast.error(extract_message(err, 'Failed to regenerate invitation'))
                    }
                  }}
                  disabled={regenMutation.isPending}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate Invitation Link
                </Button>
              )}
              <div className="border-t border-border pt-3">
                <p className="text-xs font-semibold text-muted-foreground mb-2">
                  Sent Emails ({emails.length})
                </p>
                {emails.map((em) => (
                  <div key={em.id} className="text-xs py-1 border-b border-border last:border-0">
                    <p className="font-medium truncate">{em.subject}</p>
                    <p className="text-muted-foreground">
                      {em.deliveryStatus} • {formatDateTime(em.sentAt)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {lead.payment && (
            <Card>
              <CardHeader>
                <CardTitle>Application Payment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Status</span>
                  <StatusBadge status={lead.payment.status ?? ''} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Amount</span>
                  <span className="font-medium">
                    {formatCurrency(lead.payment.amount ?? 0, lead.payment.currency ?? 'NGN')}
                  </span>
                </div>
                {lead.payment.reference && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Reference</span>
                    <span className="font-mono text-xs">{lead.payment.reference}</span>
                  </div>
                )}
                {isPaymentPaid(lead.payment.status ?? '') && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    disabled={downloadingReceipt}
                    onClick={async () => {
                      setDownloadingReceipt(true)
                      try {
                        await downloadAdminPaymentReceipt(
                          lead.payment!.id!,
                          lead.payment!.reference!,
                        )
                      } catch (err) {
                        toast.error(extract_message(err, 'Failed to download receipt'))
                      } finally {
                        setDownloadingReceipt(false)
                      }
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {downloadingReceipt ? 'Downloading...' : 'Download Receipt'}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <EmailComposerModal
        open={emailOpen}
        onOpenChange={setEmailOpen}
        lead={lead}
        invitation={invitation}
      />
      <HandoverModal
        open={handoverOpen}
        onOpenChange={setHandoverOpen}
        lead={lead}
      />
    </div>
  )
}
