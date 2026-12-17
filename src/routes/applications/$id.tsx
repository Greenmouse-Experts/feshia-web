import { useEffect, useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_APPLICATION_STAGES,
  useAddApplicationActivity,
  useApplicationDetail,
  useApplicationStages,
  useRequestApplicationPayment,
  useUpdateApplicationStatus,
} from "@/api/applicationsApi";
import { extract_message } from "@/api/client";
import type { ActivityType, ApplicationProcessingStatus } from "@/api/types";
import { useAuth } from "@/store/authStore";
import { PageLoader } from "@/components/layout/PageLoader";
import { ErrorState } from "@/components/layout/ErrorState";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  EnquiryChatThread,
  buildThreadEntries,
  type ChatMessageInput,
} from "@/components/shared/EnquiryChatThread";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormField } from "@/components/forms/FormField";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const Route = createFileRoute("/applications/$id")({
  component: ApplicationDetailPage,
});

function ApplicationDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const { data, isLoading, isError, error, refetch } = useApplicationDetail(id);
  const { data: stages = DEFAULT_APPLICATION_STAGES } = useApplicationStages();
  const updateMutation = useUpdateApplicationStatus(id);
  const requestPaymentMutation = useRequestApplicationPayment(id);

  const [status, setStatus] =
    useState<ApplicationProcessingStatus>("Handover Accepted");
  const [internalNotes, setInternalNotes] = useState("");
  const [studentVisibleNote, setStudentVisibleNote] = useState("");
  const [commType, setCommType] = useState<ActivityType>("EMAIL");

  useEffect(() => {
    if (data?.application) {
      setStatus(data.application.processingStatus);
      setInternalNotes(data.application.internalNotes);
    }
  }, [data]);

  const addActivityMutation = useAddApplicationActivity(
    id,
    data?.enquiry.id ?? "",
  );

  const threadEntries = useMemo(() => {
    if (!data) return [];
    return buildThreadEntries(
      data.enquiry.message,
      data.enquiry.createdAt,
      data.activities,
    );
  }, [data]);

  if (isLoading) return <PageLoader label="Loading application record..." />;
  if (isError || !data) {
    return (
      <ErrorState
        title="Unable to load application record"
        error={error}
        onRetry={() => refetch()}
        backTo="/applications"
        backLabel="Back to Applications"
      />
    );
  }

  const { application, enquiry, transfer } = data;

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await updateMutation.mutateAsync({
        processingStatus: status,
        internalNotes,
        studentVisibleNote,
        adminId: user?.id ?? "usr-app-1",
        adminName: user?.name ?? "Application Admin",
      });
      setStudentVisibleNote("");
      if (status === "Qualified") {
        if (result.applicationPaymentStatus === "PENDING") {
          toast.success(
            "Application marked Qualified — university processing fee invoice sent to the student.",
          );
        } else if (result.applicationPaymentStatus !== "PAID") {
          toast.warning(
            "Application is Qualified, but no fee invoice was created. Ask a Super Admin to enable the University Application Fee (Stage 2) in Settings.",
          );
        } else {
          toast.success("Internal processing status updated");
        }
      } else {
        toast.success("Internal processing status updated");
      }
    } catch (err) {
      toast.error(extract_message(err, "Failed to update status"));
    }
  };

  const handleRequestApplicationFee = async () => {
    try {
      if (application.processingStatus !== "Qualified") {
        const qualified = await updateMutation.mutateAsync({
          processingStatus: "Qualified",
          internalNotes,
          adminId: user?.id ?? "usr-app-1",
          adminName: user?.name ?? "Application Admin",
        });
        setStatus(qualified.processingStatus);
      }
      const result = await requestPaymentMutation.mutateAsync(
        "Your documents have been verified and you are qualified! Please complete your university application fee so we can submit your application.",
      );
      if (result.applicationPaymentStatus === "PENDING") {
        toast.success("University application fee invoice sent to the student.");
      } else if (result.applicationPaymentStatus === "PAID") {
        toast.success("University application fee is already paid.");
      } else {
        toast.warning(
          "No fee invoice was created. Ask a Super Admin to enable the University Application Fee (Stage 2) in Settings, then try again.",
        );
      }
    } catch (err) {
      toast.error(extract_message(err, "Failed to request application fee"));
    }
  };

  const handleSendChatMessage = async ({
    message,
    attachments,
  }: ChatMessageInput) => {
    try {
      await addActivityMutation.mutateAsync({
        type: commType,
        notes: message || "Shared document attachment(s).",
        isInternal: false,
        attachments: attachments.length > 0 ? attachments : undefined,
        adminId: user?.id ?? "usr-app-1",
        adminName: user?.name ?? "Application Admin",
      });
      toast.success("Communication logged");
    } catch (err) {
      toast.error(extract_message(err, "Failed to log communication"));
      throw err;
    }
  };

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
            {enquiry.universityName ?? enquiry.destinationCountry} —{" "}
            {enquiry.programmeInterest}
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
              <FormField label="Processing Stage" required>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    setStatus(v as ApplicationProcessingStatus)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stages.map((s) => (
                      <SelectItem key={s.value} value={s.label}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField
                label="Internal Processing Notes"
                hint="External instituiton submissions occur outside FESHIA."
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

              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? "Saving..." : "Save Progress"}
              </Button>
            </form>

            {(application.applicationPaymentStatus ||
              application.applicationPayment) && (
              <div className="mt-5 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">
                  Institution Processing Fee
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span>Status</span>
                  <StatusBadge
                    status={
                      application.applicationPaymentStatus ?? "NOT_REQUESTED"
                    }
                  />
                </div>
                {application.applicationPayment && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span>Amount</span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(
                          application.applicationPayment.amount,
                          application.applicationPayment.currency,
                        )}
                      </span>
                    </div>
                    {application.applicationPayment.reference && (
                      <div className="flex items-center justify-between gap-2">
                        <span>Reference</span>
                        <span className="font-mono text-foreground break-all text-right">
                          {application.applicationPayment.reference}
                        </span>
                      </div>
                    )}
                  </>
                )}
                {application.applicationPaymentStatus === "PENDING" &&
                  !application.isApplicationFeePaid && (
                    <p className="text-amber-700">
                      Waiting for the student to pay the university application
                      fee. Progression to Application Preparation or Application
                      Submitted is blocked until it is paid.
                    </p>
                  )}
                {(!application.applicationPaymentStatus ||
                  application.applicationPaymentStatus === "NOT_REQUESTED") && (
                  <>
                    <p>
                      No university application fee has been requested yet.
                      Marking the application Qualified creates the fee invoice
                      using the amount configured by the Super Admin. If it
                      stays Not Requested, the Stage 2 fee is likely disabled —
                      a Super Admin can enable it in Settings.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      className="w-full"
                      disabled={
                        updateMutation.isPending ||
                        requestPaymentMutation.isPending
                      }
                      onClick={() => void handleRequestApplicationFee()}
                    >
                      {updateMutation.isPending ||
                      requestPaymentMutation.isPending
                        ? "Requesting..."
                        : application.processingStatus === "Qualified"
                          ? "Request Application Fee"
                          : "Mark Qualified & Request Application Fee"}
                    </Button>
                  </>
                )}
              </div>
            )}

            {transfer && (
              <div className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground">Handover Origin</p>
                <p>From: {transfer.fromRepName}</p>
                <p>Accepted: {formatDateTime(transfer.acceptedAt)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <EnquiryChatThread
          key={enquiry.id}
          entries={threadEntries}
          title={enquiry.universityName ?? enquiry.destinationCountry}
          subtitle={[
            enquiry.programmeInterest,
            enquiry.studyLevel,
            enquiry.intake,
          ]
            .filter(Boolean)
            .join(" • ")}
          meta={enquiry.referenceNumber}
          counterpartName={user?.name ?? "Application Admin"}
          ownLabel={enquiry.fullName}
          isSending={addActivityMutation.isPending}
          onSendMessage={handleSendChatMessage}
          placeholder="Log admission communication, CAS/I-20 update, or document check..."
          emptyTitle="No communications yet"
          emptyDescription="Log a call, email, meeting or note for this application below."
          ariaLabel="Application communication history"
          className="flex h-[620px] flex-col overflow-hidden lg:col-span-2"
          composerControls={
            <div className="mb-2">
              <Select
                value={commType}
                onValueChange={(v) => setCommType(v as ActivityType)}
              >
                <SelectTrigger className="w-40" aria-label="Communication type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="CALL">Call</SelectItem>
                  <SelectItem value="MEETING">Meeting</SelectItem>
                  <SelectItem value="NOTE">Note</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />
      </div>
    </div>
  );
}
