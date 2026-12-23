import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Bell,
  Calendar,
  CreditCard,
  FileText,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "@/store/authStore";
import { useDisplayCurrency } from "@/store/currencyStore";
import { useStudentDashboard } from "@/api/studentApi";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageLoader } from "@/components/layout/PageLoader";
import { ErrorState } from "@/components/layout/ErrorState";
import { StatCard } from "@/components/data-display/StatCard";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatAppointmentDateTime } from "@/lib/utils";

export const Route = createFileRoute("/student/")({
  component: StudentDashboardPage,
});

function StudentDashboardPage() {
  const { user } = useAuth();
  const { formatFeeWithNote } = useDisplayCurrency();
  const dashboardQuery = useStudentDashboard(user?.id ?? "");

  if (dashboardQuery.isLoading)
    return <PageLoader label="Loading your student dashboard..." />;
  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <ErrorState
        title="Unable to load student dashboard"
        error={dashboardQuery.error}
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const { data } = dashboardQuery;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "Student"}`}
        description="Track your linked Institution enquiries, upcoming consultations, and blog submissions."
        actions={
          <Button asChild variant="accent">
            <Link to="/student/appointments">Book Appointment</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Linked Enquiries"
          value={data.summary.totalEnquiries}
          icon={MessageSquare}
        />
        <StatCard
          label="Appointments"
          value={data.summary.upcomingAppointments}
          icon={Calendar}
        />
        <StatCard
          label="Submitted Blogs"
          value={data.summary.submittedBlogs}
          icon={FileText}
        />
        <StatCard
          label="Notifications"
          value={data.summary.unreadNotifications}
          icon={Bell}
        />
      </div>

      {data.pendingPayments.length > 0 && (
        <Card className="border-accent/40 bg-secondary/30">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-accent" />
              Pending Payments ({data.pendingPayments.length})
            </CardTitle>
            <Link
              to="/student/payments"
              className="text-xs font-medium text-accent hover:underline"
            >
              View All Payments
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.pendingPayments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5"
              >
                <div>
                  <p className="font-semibold text-sm">
                    {payment.description ||
                      (payment.paymentType === "APPLICATION_FEE"
                        ? "FESHIA Institution Processing Fee"
                        : "FESHIA Application Processing Fee")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {payment.paymentType === "APPLICATION_FEE"
                      ? "Institution Processing Fee"
                      : "Processing Fee"}
                    {payment.enquiryReference
                      ? ` • ${payment.enquiryReference}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {(() => {
                    const fee = formatFeeWithNote(
                      payment.amount,
                      payment.currency,
                    );
                    return (
                      <div className="text-right">
                        <span className="font-bold text-sm">{fee.primary}</span>
                        {fee.original && (
                          <p className="text-[11px] text-muted-foreground">
                            (Est. • charged {fee.original})
                          </p>
                        )}
                      </div>
                    );
                  })()}
                  <StatusBadge status={payment.status} />
                  <Button asChild size="sm" variant="accent">
                    <Link to="/student/payments">Pay Now</Link>
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Your Linked Enquiries</CardTitle>
            <Link
              to="/student/enquiries"
              className="text-xs font-medium text-accent hover:underline"
            >
              View All
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.enquiries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No linked enquiries yet.
              </p>
            ) : (
              data.enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3.5"
                >
                  <div>
                    <p className="text-xs font-mono text-muted-foreground">
                      {enq.referenceNumber}
                    </p>
                    <p className="font-semibold text-sm">
                      {enq.universityName ?? enq.destinationCountry}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {enq.programmeInterest}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={enq.studentFacingStatus} />
                    <Button asChild size="sm" variant="outline">
                      <Link to="/student/enquiries/$id" params={{ id: enq.id }}>
                        Follow Up
                      </Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Upcoming Appointments</CardTitle>
            <Link
              to="/student/appointments"
              className="text-xs font-medium text-accent hover:underline"
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.appointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No upcoming appointments booked.
              </p>
            ) : (
              data.appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3.5"
                >
                  <div>
                    <p className="font-semibold text-sm">{apt.type}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatAppointmentDateTime(apt.scheduledAt)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Advisor: {apt.adminName ?? "Pending assignment"}
                    </p>
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
