import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRightLeft,
  CheckCircle2,
  Database,
  MailCheck,
  Send,
  UserCheck,
  Users,
} from "lucide-react";
import { useAdminReports } from "@/api/adminApi";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageLoader } from "@/components/layout/PageLoader";
import { ErrorState } from "@/components/layout/ErrorState";
import { StatCard } from "@/components/data-display/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  component: AdminOverviewPage,
});

function AdminOverviewPage() {
  const {
    data: reports,
    isLoading,
    isError,
    error,
    refetch,
  } = useAdminReports();

  if (isLoading) return <PageLoader label="Loading platform analytics..." />;
  if (isError || !reports) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Platform Analytics & Executive Overview"
          description="Live conversion funnel, invitation tracking, applications, and institution cache status."
        />
        <ErrorState
          title="Failed to load platform analytics"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const statusEntries = Object.entries(reports.byStatus);
  const sourceEntries = Object.entries(reports.bySource);
  const stageEntries = Object.entries(reports.applicationsByStage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Analytics & Executive Overview"
        description="Live conversion funnel, invitation tracking, applications, and institution cache status."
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
        <StatCard
          label="Total Enquiries"
          value={reports.totalEnquiries}
          icon={Users}
        />
        <StatCard
          label="Invitations Sent"
          value={reports.invitationsSent}
          icon={Send}
        />
        <StatCard
          label="Invitations Used"
          value={reports.invitationsUsed}
          icon={MailCheck}
        />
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
              <p className="text-sm text-muted-foreground">
                No lead records recorded yet.
              </p>
            ) : (
              statusEntries.map(([status, count]) => (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{status}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {count}
                    </span>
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
              <p className="text-sm text-muted-foreground">
                No source data recorded yet.
              </p>
            ) : (
              sourceEntries.map(([source, count]) => (
                <div
                  key={source}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <Badge variant="outline">{source}</Badge>
                  <span className="text-sm font-semibold tabular-nums">
                    {count}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Applications by Processing Stage ({reports.applicationsTotal})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stageEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active application stages recorded yet.
              </p>
            ) : (
              stageEntries.map(([stage, count]) => (
                <div
                  key={stage}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <Badge variant="outline">{stage}</Badge>
                  <span className="text-sm font-semibold tabular-nums">
                    {count}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-accent" />
              Directory Cache Health
            </CardTitle>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/settings">Manage Sync</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <span className="text-muted-foreground">Cached Universities</span>
              <span className="font-semibold tabular-nums">
                {reports.cachedUniversities}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <span className="text-muted-foreground">Last Sync Timestamp</span>
              <span className="text-xs font-medium">
                {reports.lastSyncedAt
                  ? formatDateTime(reports.lastSyncedAt)
                  : "Not yet synced"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
