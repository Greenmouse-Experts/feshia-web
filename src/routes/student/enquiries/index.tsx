import { Link, createFileRoute } from '@tanstack/react-router'
import { MessageSquarePlus } from 'lucide-react'
import { useAuth } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import { useStudentEnquiries } from '@/api/studentApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

export const Route = createFileRoute('/student/enquiries/')({
  component: StudentEnquiriesPage,
})

function StudentEnquiriesPage() {
  const { user } = useAuth()
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)
  const enquiriesQuery = useStudentEnquiries(user?.id ?? '')

  if (enquiriesQuery.isLoading) return <PageLoader label="Loading your enquiries..." />

  const enquiries = enquiriesQuery.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Enquiries"
        description="View your linked study abroad enquiries and submit follow-up messages to your advisor."
        actions={
          <Button
            variant="accent"
            onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Enquiry
          </Button>
        }
      />

      {enquiriesQuery.isError ? (
        <ErrorState
          title="Unable to load enquiries"
          error={enquiriesQuery.error}
          onRetry={() => enquiriesQuery.refetch()}
        />
      ) : !enquiries || enquiries.length === 0 ? (
        <EmptyState
          title="No linked enquiries yet"
          description="Submit a new study abroad enquiry here, or wait for enquiries submitted before registration to be linked to your email."
          action={
            <Button
              variant="accent"
              onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
            >
              <MessageSquarePlus className="h-4 w-4" />
              Submit New Enquiry
            </Button>
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Institution / Destination</TableHead>
                <TableHead>Programme</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enquiries.map((enq) => (
                <TableRow key={enq.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {enq.referenceNumber}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{enq.universityName ?? enq.destinationCountry}</p>
                    <p className="text-xs text-muted-foreground">
                      {enq.universityName ? enq.destinationCountry : 'General Destination Enquiry'}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm">
                    <p className="font-medium text-foreground">{enq.programmeInterest}</p>
                    {(enq.studyLevel || enq.intake) && (
                      <p className="text-xs text-muted-foreground">
                        {[enq.studyLevel, enq.intake].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={enq.studentFacingStatus} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(enq.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link to="/student/enquiries/$id" params={{ id: enq.id }}>
                        View & Follow Up
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
