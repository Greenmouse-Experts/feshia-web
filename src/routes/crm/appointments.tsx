import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  MoreHorizontal,
  Search,
  Video,
  MapPin,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { extract_message } from "@/api/client";
import {
  useApplicationAdmins,
  useCrmAppointments,
  useUpdateCrmAppointment,
} from "@/api/crmApi";
import type { Appointment, AppointmentStatus } from "@/api/types";
import { Pagination } from "@/components/data-display/Pagination";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageLoader } from "@/components/layout/PageLoader";
import { EmptyState } from "@/components/layout/EmptyState";
import { ErrorState } from "@/components/layout/ErrorState";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FormField } from "@/components/forms/FormField";
import {
  formatAppointmentDateTime,
  fromUtcDatetimeLocalValue,
  toUtcDatetimeLocalValue,
} from "@/lib/utils";
import { AvailabilityManager } from "./-components/AvailabilityManager";

const APPOINTMENT_STATUSES: Array<"ALL" | AppointmentStatus> = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "RESCHEDULED",
  "CANCELLED",
];

const searchSchema = z.object({
  search: z.string().optional(),
  status: z
    .enum(["ALL", "PENDING", "CONFIRMED", "RESCHEDULED", "CANCELLED"])
    .optional()
    .catch("ALL"),
  page: z.coerce.number().int().min(1).optional().catch(1),
});

export const Route = createFileRoute("/crm/appointments")({
  validateSearch: (search) => searchSchema.parse(search),
  component: CrmAppointmentsPage,
});

function CrmAppointmentsPage() {
  const {
    search = "",
    status: statusFilter = "ALL",
    page = 1,
  } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const appointmentsQuery = useCrmAppointments({
    page,
    limit: 20,
    search,
    status: statusFilter,
  });
  const adminsQuery = useApplicationAdmins();
  const updateMutation = useUpdateCrmAppointment();

  const [activeTab, setActiveTab] = useState<"queue" | "availability">("queue");
  const [modalMode, setModalMode] = useState<"confirm" | "reschedule" | null>(
    null,
  );
  const [activeApt, setActiveApt] = useState<Appointment | null>(null);
  const [scheduledLocal, setScheduledLocal] = useState("");
  const [assignedAdminId, setAssignedAdminId] = useState("");
  const [locationDetails, setLocationDetails] = useState("");
  const [notes, setNotes] = useState("");
  const [detailsApt, setDetailsApt] = useState<Appointment | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const appointments = appointmentsQuery.data?.items ?? [];
  const meta = appointmentsQuery.data?.meta ?? {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  };
  const admins = adminsQuery.data ?? [];

  const openModal = (apt: Appointment, mode: "confirm" | "reschedule") => {
    setActiveApt(apt);
    setModalMode(mode);
    setScheduledLocal(toUtcDatetimeLocalValue(apt.scheduledAt));
    setAssignedAdminId(apt.adminId ?? "UNASSIGNED");
    setLocationDetails(apt.locationDetails ?? "");
    setNotes(apt.notes ?? "");
  };

  const closeModal = () => {
    setModalMode(null);
    setActiveApt(null);
  };

  const handleCancel = async (apt: Appointment) => {
    try {
      await updateMutation.mutateAsync({
        appointmentId: apt.id,
        status: "CANCELLED",
      });
      toast.success(`Appointment for ${apt.studentName} cancelled.`);
    } catch (err) {
      toast.error(extract_message(err, "Failed to cancel appointment"));
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApt || !modalMode) return;

    if (modalMode === "reschedule") {
      const scheduledIso = fromUtcDatetimeLocalValue(scheduledLocal);
      if (!scheduledIso) {
        toast.error("Please enter a valid date and time.");
        return;
      }
      try {
        await updateMutation.mutateAsync({
          appointmentId: activeApt.id,
          status: "RESCHEDULED",
          scheduledAt: scheduledIso,
          adminId:
            assignedAdminId && assignedAdminId !== "UNASSIGNED"
              ? assignedAdminId
              : undefined,
          locationDetails: locationDetails.trim(),
          notes: notes.trim(),
        });
        toast.success(
          "Appointment rescheduled! Student can now accept or decline.",
        );
        closeModal();
      } catch (err) {
        toast.error(extract_message(err, "Failed to reschedule appointment"));
      }
      return;
    }

    try {
      await updateMutation.mutateAsync({
        appointmentId: activeApt.id,
        status: "CONFIRMED",
        adminId:
          assignedAdminId && assignedAdminId !== "UNASSIGNED"
            ? assignedAdminId
            : undefined,
        locationDetails: locationDetails.trim(),
        notes: notes.trim(),
      });
      toast.success(`Appointment for ${activeApt.studentName} confirmed.`);
      closeModal();
    } catch (err) {
      toast.error(extract_message(err, "Failed to confirm appointment"));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultation Appointments"
        description="Review student consultation requests, confirm or reschedule slots, and configure weekly availability."
      />

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "queue" | "availability")}
        className="space-y-6"
      >
        <TabsList className="h-auto max-w-full flex-wrap">
          <TabsTrigger value="queue">Appointments ({meta.total})</TabsTrigger>
          <TabsTrigger value="availability">Available Slots</TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="space-y-6">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  navigate({
                    search: (prev) => ({
                      ...prev,
                      search: e.target.value,
                      page: 1,
                    }),
                  });
                }}
                placeholder="Search by student, advisor, type, or notes..."
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  navigate({
                    search: (prev) => ({
                      ...prev,
                      status: v as "ALL" | AppointmentStatus,
                      page: 1,
                    }),
                  });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s === "ALL" ? "All Statuses" : s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {appointmentsQuery.isLoading ? (
            <PageLoader label="Loading consultation appointments..." />
          ) : appointmentsQuery.isError ? (
            <ErrorState
              title="Unable to load appointments"
              error={appointmentsQuery.error}
              onRetry={() => appointmentsQuery.refetch()}
            />
          ) : appointments.length === 0 ? (
            <EmptyState
              title="No appointments found"
              description="Student consultation bookings will appear here once scheduled or matching your filters."
            />
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Consultation &amp; Format</TableHead>
                    <TableHead>Scheduled At</TableHead>
                    <TableHead>Advisor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((apt) => {
                    const isCancelled = apt.status === "CANCELLED";
                    const isConfirmed = apt.status === "CONFIRMED";
                    const isPhysical =
                      apt.locationType === "PHYSICAL" ||
                      apt.locationType === "IN_PERSON";
                    const isVirtual = apt.locationType === "VIRTUAL";
                    const isUrl = Boolean(
                      apt.locationDetails &&
                      /^https?:\/\//i.test(apt.locationDetails),
                    );
                    return (
                      <TableRow
                        key={apt.id}
                        className="cursor-pointer"
                        onClick={() => setDetailsApt(apt)}
                      >
                        <TableCell>
                          <p className="font-medium text-sm">
                            {apt.studentName}
                          </p>
                          {(apt.studentEmail || apt.student?.email) && (
                            <p className="text-xs text-muted-foreground">
                              {apt.studentEmail ?? apt.student?.email}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-sm space-y-1">
                          <p>{apt.type}</p>
                          {apt.locationType && (
                            <Badge
                              variant="outline"
                              className="gap-1 text-[10px]"
                            >
                              {isPhysical ? (
                                <MapPin className="h-3 w-3" />
                              ) : (
                                <Video className="h-3 w-3" />
                              )}
                              {isPhysical
                                ? "Physical"
                                : isVirtual
                                  ? "Virtual"
                                  : apt.locationType}
                            </Badge>
                          )}
                          {apt.locationDetails &&
                            (isUrl ? (
                              <a
                                href={apt.locationDetails}
                                target="_blank"
                                rel="noreferrer"
                                className="block max-w-[220px] truncate text-xs text-accent hover:underline"
                              >
                                {apt.locationDetails}
                              </a>
                            ) : (
                              <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                                {apt.locationDetails}
                              </p>
                            ))}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatAppointmentDateTime(apt.scheduledAt)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {apt.adminName ?? "Unassigned"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={apt.status} />
                        </TableCell>
                        <TableCell className="max-w-xs text-xs text-muted-foreground space-y-1">
                          <p className="truncate">{apt.notes || "—"}</p>
                          {apt.rescheduleResponseNote && (
                            <p className="truncate text-foreground">
                              Student note: {apt.rescheduleResponseNote}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div
                            className="relative inline-block"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setOpenMenuId(
                                  openMenuId === apt.id ? null : apt.id,
                                )
                              }
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                            {openMenuId === apt.id && (
                              <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-border bg-popover p-1 text-sm shadow-md">
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setDetailsApt(apt);
                                  }}
                                >
                                  <Eye className="h-4 w-4" /> View details
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    isCancelled ||
                                    isConfirmed ||
                                    updateMutation.isPending
                                  }
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent disabled:opacity-50 disabled:pointer-events-none"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    openModal(apt, "confirm");
                                  }}
                                >
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />{" "}
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    isCancelled || updateMutation.isPending
                                  }
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent disabled:opacity-50 disabled:pointer-events-none"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    openModal(apt, "reschedule");
                                  }}
                                >
                                  <CalendarClock className="h-4 w-4" />{" "}
                                  Reschedule
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    isCancelled || updateMutation.isPending
                                  }
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-destructive hover:bg-accent disabled:opacity-50 disabled:pointer-events-none"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    handleCancel(apt);
                                  }}
                                >
                                  <XCircle className="h-4 w-4" /> Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <Pagination meta={meta} className="px-4 pb-4" />
            </Card>
          )}
        </TabsContent>

        <TabsContent value="availability">
          <AvailabilityManager />
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(activeApt && modalMode)}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {modalMode === "reschedule"
                ? "Reschedule Appointment"
                : "Confirm Appointment"}
            </DialogTitle>
            <DialogDescription>
              {modalMode === "reschedule"
                ? `Propose a new consultation date and time for ${activeApt?.studentName}. The student can accept, decline, or cancel.`
                : activeApt?.locationType === "PHYSICAL" ||
                    activeApt?.locationType === "IN_PERSON"
                  ? `Confirm the physical consultation for ${activeApt?.studentName} and optionally provide the office / physical address.`
                  : activeApt?.locationType === "VIRTUAL"
                    ? `Confirm the virtual consultation for ${activeApt?.studentName} and optionally share an online meeting link.`
                    : `Confirm the consultation for ${activeApt?.studentName} and optionally share a meeting link or physical address.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleModalSubmit} className="space-y-3">
            {activeApt && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs">
                <span className="text-muted-foreground">
                  Requested format for{" "}
                  <strong className="text-foreground">{activeApt.type}</strong>
                </span>
                <Badge variant="outline" className="gap-1">
                  {activeApt.locationType === "PHYSICAL" ||
                  activeApt.locationType === "IN_PERSON" ? (
                    <>
                      <MapPin className="h-3 w-3" />
                      Physical
                    </>
                  ) : (
                    <>
                      <Video className="h-3 w-3" />
                      Virtual
                    </>
                  )}
                </Badge>
              </div>
            )}

            {modalMode === "reschedule" && (
              <FormField
                label="New Date & Time (UTC)"
                hint="All consultation slots use UTC."
                required
              >
                <Input
                  type="datetime-local"
                  value={scheduledLocal}
                  onChange={(e) => setScheduledLocal(e.target.value)}
                  required
                />
              </FormField>
            )}

            <FormField
              label={
                activeApt?.locationType === "PHYSICAL" ||
                activeApt?.locationType === "IN_PERSON"
                  ? "Physical Address (Optional)"
                  : activeApt?.locationType === "VIRTUAL"
                    ? "Meeting Link (Optional)"
                    : "Location Details (Optional)"
              }
              hint={
                activeApt?.locationType === "PHYSICAL" ||
                activeApt?.locationType === "IN_PERSON"
                  ? "Optional — provide the office or physical meeting address for the student."
                  : activeApt?.locationType === "VIRTUAL"
                    ? "Optional — paste the Google Meet, Zoom, or video consultation link if you have one ready."
                    : "Optional — meeting URL or physical office address"
              }
            >
              <Input
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
                placeholder={
                  activeApt?.locationType === "PHYSICAL" ||
                  activeApt?.locationType === "IN_PERSON"
                    ? "e.g. FESHIA Advisory Office, 14 Adeola Odeku St, Lagos"
                    : "https://meet.google.com/abc-defg-hij"
                }
              />
            </FormField>

            {adminsQuery.isLoading ? (
              <FormField label="Assign Advisor (Optional)">
                <Input value="Loading advisors..." disabled readOnly />
              </FormField>
            ) : adminsQuery.isError ? (
              <ErrorState
                title="Unable to load advisors"
                error={adminsQuery.error}
                onRetry={() => adminsQuery.refetch()}
              />
            ) : (
              admins.length > 0 && (
                <FormField label="Assign Advisor (Optional)">
                  <Select
                    value={assignedAdminId}
                    onValueChange={setAssignedAdminId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Keep unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                      {activeApt?.adminId &&
                        !admins.some(
                          (admin) => admin.id === activeApt.adminId,
                        ) && (
                          <SelectItem value={activeApt.adminId}>
                            {activeApt.adminName ?? "Current Advisor"}
                          </SelectItem>
                        )}
                      {admins.map((admin) => (
                        <SelectItem key={admin.id} value={admin.id}>
                          {admin.name} ({admin.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              )
            )}

            <FormField label="Notes">
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  modalMode === "reschedule"
                    ? "Reason for rescheduling or meeting instructions..."
                    : "Confirmed consultation instructions..."
                }
              />
            </FormField>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeModal}>
                Close
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending
                  ? "Saving..."
                  : modalMode === "reschedule"
                    ? "Send Reschedule"
                    : "Confirm Appointment"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(detailsApt)}
        onOpenChange={(open) => {
          if (!open) setDetailsApt(null);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
            <DialogDescription>
              Full consultation request details for {detailsApt?.studentName}.
            </DialogDescription>
          </DialogHeader>
          {detailsApt && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/40 p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Scheduled</p>
                  <p className="font-semibold text-foreground">
                    {formatAppointmentDateTime(detailsApt.scheduledAt)}
                  </p>
                </div>
                <StatusBadge status={detailsApt.status} />
              </div>
              <dl className="divide-y divide-border text-xs">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Student</dt>
                  <dd className="text-right font-medium text-foreground">
                    {detailsApt.studentName}
                    {(detailsApt.studentEmail ?? detailsApt.student?.email)
                      ? ` (${detailsApt.studentEmail ?? detailsApt.student?.email})`
                      : ""}
                  </dd>
                </div>
                {(detailsApt.studentPhone ?? detailsApt.student?.phone) && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Phone</dt>
                    <dd className="text-right font-medium text-foreground">
                      {detailsApt.studentPhone ?? detailsApt.student?.phone}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="text-right font-medium text-foreground">
                    {detailsApt.type}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Format</dt>
                  <dd className="text-right font-medium text-foreground">
                    {detailsApt.locationType ?? "—"}
                  </dd>
                </div>
                {detailsApt.locationDetails && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Location</dt>
                    <dd className="text-right text-foreground break-all">
                      {/^https?:\/\//i.test(detailsApt.locationDetails) ? (
                        <a
                          href={detailsApt.locationDetails}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent hover:underline"
                        >
                          {detailsApt.locationDetails}
                        </a>
                      ) : (
                        detailsApt.locationDetails
                      )}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Advisor</dt>
                  <dd className="text-right font-medium text-foreground">
                    {detailsApt.adminName ??
                      detailsApt.admin?.name ??
                      "Unassigned"}
                    {detailsApt.admin?.email
                      ? ` (${detailsApt.admin.email})`
                      : ""}
                  </dd>
                </div>
                {detailsApt.createdAt && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Requested</dt>
                    <dd className="text-right text-foreground">
                      {formatAppointmentDateTime(detailsApt.createdAt)}
                    </dd>
                  </div>
                )}
                {detailsApt.updatedAt && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Updated</dt>
                    <dd className="text-right text-foreground">
                      {formatAppointmentDateTime(detailsApt.updatedAt)}
                    </dd>
                  </div>
                )}
              </dl>
              {detailsApt.notes && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold text-muted-foreground mb-1">
                    Notes
                  </p>
                  <p className="text-foreground whitespace-pre-wrap">
                    {detailsApt.notes}
                  </p>
                </div>
              )}
              {detailsApt.rescheduleResponseNote && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold text-muted-foreground mb-1">
                    Student Response
                  </p>
                  <p className="text-foreground whitespace-pre-wrap">
                    {detailsApt.rescheduleResponseNote}
                  </p>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setDetailsApt(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
