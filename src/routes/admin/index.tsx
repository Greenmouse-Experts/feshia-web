import { Link, createFileRoute } from '@tanstack/react-router'
import { Building2, CheckCircle2, GraduationCap, TrendingUp, Users } from 'lucide-react'
import { useAdminReports } from '@/api/adminApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatCard } from '@/components/data-display/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/admin/')({
  component: AdminOverviewPage,
})

function AdminOverviewPage() {
  const { data: reports, isLoading } = useAdminReports()

  if (isLoading || !reports) return <PageLoader label="Loading platform analytics..." />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Analytics & Executive Overview"
        description="Monitor lead conversion, registered students, directory sync coverage, and cross-team operations."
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Enquiries" value={reports.totalEnquiries} icon={Users} />
        <StatCard
          label="Qualified / Transferred"
          value={reports.qualifiedLeads}
          hint={`${reports.conversionRate}% qualification rate`}
          icon={TrendingUp}
        />
        <StatCard label="Registered Students" value={reports.registeredStudents} icon={GraduationCap} />
        <StatCard label="Cached Universities" value={reports.totalUniversities} icon={Building2} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-accent" />
            Enquiries by Study Destination
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {reports.byDestination.map((row) => (
            <div key={row.country} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{row.country}</span>
                <span className="tabular-nums text-muted-foreground">{row.enquiries} leads</span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{
                    width: `${Math.min(100, Math.max(8, (row.enquiries / Math.max(1, reports.totalEnquiries)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
