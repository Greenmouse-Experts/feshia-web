import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRightLeft,
  CheckCircle2,
  MailCheck,
  Send,
  UserCheck,
  Users,
} from 'lucide-react'
import { useAdminReports } from '@/api/adminApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatCard } from '@/components/data-display/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const Route = createFileRoute('/admin/')({
  component: AdminOverviewPage,
})

function AdminOverviewPage() {
  const { data: reports, isLoading } = useAdminReports()

  if (isLoading || !reports) return <PageLoader label="Loading platform analytics..." />

  const statusEntries = Object.entries(reports.byStatus)
  const sourceEntries = Object.entries(reports.bySource)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Analytics & Executive Overview"
        description="Live conversion funnel, invitation tracking, and cross-team operations."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/crm">CRM Queue</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/applications">Applications</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/cms">CMS</Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total Enquiries" value={reports.totalEnquiries} icon={Users} />
        <StatCard label="Invitations Sent" value={reports.invitationsSent} icon={Send} />
        <StatCard label="Invitations Used" value={reports.invitationsUsed} icon={MailCheck} />
        <StatCard
          label="Students Linked"
          value={reports.registeredStudentsLinked}
          icon={UserCheck}
        />
        <StatCard
          label="Transferred Apps"
          value={reports.transferredApplications}
          icon={ArrowRightLeft}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-accent" />
              Leads by Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {statusEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No lead records recorded yet.</p>
            ) : (
              statusEntries.map(([status, count]) => (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{status}</span>
                    <span className="tabular-nums text-muted-foreground">{count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{
                        width: `${Math.min(100, Math.max(8, (count / Math.max(1, reports.totalEnquiries)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leads by Acquisition Source</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sourceEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No source data recorded yet.</p>
            ) : (
              sourceEntries.map(([source, count]) => (
                <div
                  key={source}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <Badge variant="outline">{source}</Badge>
                  <span className="text-sm font-semibold tabular-nums">{count}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
