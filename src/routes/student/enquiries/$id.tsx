import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/store/authStore'
import { extract_message } from '@/api/client'
import { usePostStudentFollowUp, useStudentEnquiryDetail } from '@/api/studentApi'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/student/enquiries/$id')({
  component: StudentEnquiryDetailPage,
})

function StudentEnquiryDetailPage() {
  const { id } = Route.useParams()
  const { user } = useAuth()
  const enquiryQuery = useStudentEnquiryDetail(user?.id ?? '', id)
  const followUpMutation = usePostStudentFollowUp(user?.id ?? '', id)
  const [message, setMessage] = useState('')

  if (enquiryQuery.isLoading) return <PageLoader label="Loading enquiry details..." />
  if (enquiryQuery.isError || !enquiryQuery.data) {
    return (
      <ErrorState
        title="Unable to load enquiry"
        error={enquiryQuery.error}
        onRetry={() => enquiryQuery.refetch()}
        backTo="/student/enquiries"
        backLabel="Back to My Enquiries"
      />
    )
  }

  const { enquiry, activities } = enquiryQuery.data

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return
    try {
      await followUpMutation.mutateAsync(message.trim())
      setMessage('')
      toast.success('Follow-up message sent to your advisor')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to send follow-up'))
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/student/enquiries"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Enquiries
      </Link>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">{enquiry.referenceNumber}</p>
            <CardTitle className="mt-1 text-xl">
              {enquiry.universityName ?? enquiry.destinationCountry}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {enquiry.programmeInterest} • {enquiry.studyLevel}
            </p>
          </div>
          <StatusBadge status={enquiry.studentFacingStatus} />
        </CardHeader>
        <CardContent className="border-t border-border pt-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-1">Your Original Message</p>
          <p>{enquiry.message}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Updates & Follow-Up Messages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {activities.map((act) => (
              <div
                key={act.id}
                className={`rounded-lg border p-3.5 text-sm ${
                  act.type === 'STUDENT_FOLLOWUP'
                    ? 'border-pink-200 bg-pink-50/50 ml-6'
                    : 'border-border bg-secondary/40 mr-6'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span className="font-semibold text-foreground">
                    {act.type === 'STUDENT_FOLLOWUP'
                      ? 'You'
                      : act.adminName ?? 'FESHIA Advisor'}
                  </span>
                  <span>{formatDateTime(act.createdAt)}</span>
                </div>
                <p>{act.notes}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleFollowUp} className="space-y-3 border-t border-border pt-4">
            <Textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a follow-up message or upload note for your FESHIA advisor..."
            />
            <div className="flex justify-end">
              <Button type="submit" variant="accent" disabled={followUpMutation.isPending}>
                <Send className="h-4 w-4" />
                {followUpMutation.isPending ? 'Sending...' : 'Send Follow-Up'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
