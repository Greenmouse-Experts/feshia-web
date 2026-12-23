import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { extract_message } from "@/api/client";
import {
  downloadStudentPaymentReceipt,
  useInitializeStudentPayment,
  usePaymentConfig,
  useStudentPayments,
  useVerifyStudentPayment,
} from "@/api/studentApi";
import type { StudentPayment } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/data-display/StatCard";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { EmptyState } from "@/components/layout/EmptyState";
import { ErrorState } from "@/components/layout/ErrorState";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageLoader } from "@/components/layout/PageLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { isPaymentPaid, launchPaystackCheckout } from "@/lib/paystack";
import { formatDateTime } from "@/lib/utils";
import { useAuth } from "@/store/authStore";
import { useDisplayCurrency } from "@/store/currencyStore";

const paymentSearchSchema = z.object({
  reference: z.string().optional(),
  trxref: z.string().optional(),
});

function paymentTypeLabel(payment: StudentPayment): string {
  return payment.paymentType === "APPLICATION_FEE"
    ? "Institution Processing Fee"
    : "Processing Fee";
}

export const Route = createFileRoute("/student/payments")({
  validateSearch: (search) => paymentSearchSchema.parse(search),
  component: StudentPaymentsPage,
});

function StudentPaymentsPage() {
  const { user } = useAuth();
  const { formatFeeWithNote } = useDisplayCurrency();
  const { reference: searchReference, trxref: searchTrxref } =
    Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const paymentsQuery = useStudentPayments(user?.id ?? "");
  const paymentConfigQuery = usePaymentConfig(Boolean(user?.id));
  const initializeMutation = useInitializeStudentPayment(user?.id ?? "");
  const verifyMutation = useVerifyStudentPayment(user?.id ?? "");

  const [activePayId, setActivePayId] = useState<string | null>(null);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null,
  );
  const verifiedCallbackRef = useRef<string | null>(null);

  useEffect(() => {
    const callbackRef = searchReference || searchTrxref;
    if (
      !callbackRef ||
      !user?.id ||
      verifiedCallbackRef.current === callbackRef
    )
      return;
    verifiedCallbackRef.current = callbackRef;

    void (async () => {
      try {
        await verifyMutation.mutateAsync(callbackRef);
        toast.success(
          "Payment verified! Your application payment receipt is ready.",
        );
      } catch (err) {
        toast.error(
          extract_message(
            err,
            "Unable to verify Paystack payment automatically",
          ),
        );
      } finally {
        navigate({ search: {}, replace: true });
      }
    })();
  }, [searchReference, searchTrxref, user?.id, navigate, verifyMutation]);

  const handleVerify = async (reference: string) => {
    if (!reference) return;
    setVerifyingRef(reference);
    try {
      await verifyMutation.mutateAsync(reference);
      toast.success("Payment status verified!");
    } catch (err) {
      toast.error(extract_message(err, "Payment verification failed"));
    } finally {
      setVerifyingRef(null);
    }
  };

  const handlePayWithPaystack = async (payment: StudentPayment) => {
    setActivePayId(payment.id);
    try {
      const initData = await initializeMutation.mutateAsync({
        paymentId: payment.id,
        callbackUrl: `${window.location.origin}/student/payments`,
      });
      const ref = initData.reference || payment.reference;
      const mode = await launchPaystackCheckout({
        accessCode: initData.accessCode,
        authorizationUrl: initData.authorizationUrl,
        fallbackReference: ref,
        onSuccess: (verifiedRef) => {
          void handleVerify(verifiedRef || ref);
        },
        onCancel: () => {
          toast.info(
            "Paystack checkout closed. You can resume payment anytime.",
          );
        },
        onError: (msg) => {
          toast.error(msg);
        },
      });
      if (mode === "redirect") {
        toast.info("Redirecting to Paystack checkout...");
      }
    } catch (err) {
      toast.error(
        extract_message(err, "Failed to initialize Paystack checkout"),
      );
    } finally {
      setActivePayId(null);
    }
  };

  const handleDownloadReceipt = async (payment: StudentPayment) => {
    setDownloadingId(payment.id);
    try {
      await downloadStudentPaymentReceipt(payment.id, payment.reference);
    } catch (err) {
      toast.error(extract_message(err, "Failed to download payment receipt"));
    } finally {
      setDownloadingId(null);
    }
  };

  if (paymentsQuery.isLoading) {
    return <PageLoader label="Loading your payments..." />;
  }

  const payments = paymentsQuery.data ?? [];
  const paidCount = payments.filter((p) => isPaymentPaid(p.status)).length;
  const pendingCount = payments.filter(
    (p) => String(p.status).toUpperCase() === "PENDING",
  ).length;
  const cfg = paymentConfigQuery.data;
  const cfgFee =
    cfg && cfg.enabled && cfg.amount > 0
      ? formatFeeWithNote(cfg.amount, cfg.currency)
      : null;
  const selectedPayment =
    payments.find((p) => p.id === selectedPaymentId) ?? null;
  const selectedFee = selectedPayment
    ? formatFeeWithNote(selectedPayment.amount, selectedPayment.currency)
    : null;
  const selectedPaid = selectedPayment
    ? isPaymentPaid(selectedPayment.status)
    : false;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Payments"
        description="View your application processing invoices, pay securely via Paystack, verify transactions, and download receipts."
        actions={
          <Button asChild variant="outline">
            <Link to="/student/enquiries">View My Enquiries</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Invoices"
          value={payments.length}
          icon={CreditCard}
        />
        <StatCard label="Paid Invoices" value={paidCount} icon={CheckCircle2} />
        <StatCard label="Pending Payment" value={pendingCount} icon={Clock} />
        <StatCard
          label="Processing Fee"
          value={
            cfg
              ? cfg.enabled
                ? cfgFee
                  ? cfgFee.primary
                  : "Pending Setup"
                : "Disabled"
              : "—"
          }
          hint={cfgFee?.original ? `Est. • charged ${cfgFee.original}` : undefined}
          icon={ShieldCheck}
        />
      </div>

      {paymentsQuery.isError ? (
        <ErrorState
          title="Unable to load your payments"
          error={paymentsQuery.error}
          onRetry={() => paymentsQuery.refetch()}
        />
      ) : payments.length === 0 ? (
        <EmptyState
          title="No payment invoices yet"
          description="Once an advisor marks your enquiry as Qualified and issues an application processing invoice, you can complete payment with Paystack here or directly inside your enquiry details page."
          action={
            <Button asChild variant="accent">
              <Link to="/student/enquiries">Go to My Enquiries</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Enquiry</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => {
                const paid = isPaymentPaid(payment.status);
                const isPayingThis = activePayId === payment.id;
                const isVerifyingThis =
                  Boolean(payment.reference) &&
                  verifyingRef === payment.reference;
                const isDownloadingThis = downloadingId === payment.id;

                return (
                  <TableRow
                    key={payment.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setOpenMenuId(null);
                      setSelectedPaymentId(payment.id);
                    }}
                  >
                    <TableCell className="text-sm max-w-xs">
                      <p className="font-medium">
                        {payment.description ||
                          cfg?.description ||
                          "Application Processing Fee"}
                      </p>
                      {payment.customMessage && (
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                          {payment.customMessage}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          payment.paymentType === "APPLICATION_FEE"
                            ? "accent"
                            : "secondary"
                        }
                        className="whitespace-nowrap"
                      >
                        {paymentTypeLabel(payment)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {payment.enquiryId ? (
                        <Link
                          to="/student/enquiries/$id"
                          params={{ id: payment.enquiryId }}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono font-medium text-accent hover:underline"
                        >
                          {payment.enquiryReference || "View Enquiry"}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          {payment.enquiryReference || "—"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold text-sm whitespace-nowrap">
                      {(() => {
                        const fee = formatFeeWithNote(
                          payment.amount,
                          payment.currency,
                        );
                        return (
                          <div>
                            <p>{fee.primary}</p>
                            {fee.original && (
                              <p className="text-[11px] font-normal text-muted-foreground">
                                Est. • charged {fee.original}
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {payment.reference || "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(payment.paidAt ?? payment.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div
                        className="relative inline-block"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label="Payment actions"
                          onClick={() =>
                            setOpenMenuId(
                              openMenuId === payment.id ? null : payment.id,
                            )
                          }
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                        {openMenuId === payment.id && (
                          <div className="absolute right-0 z-20 mt-1 w-48 rounded-lg border border-border bg-popover p-1 text-sm shadow-md">
                            <button
                              type="button"
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent"
                              onClick={() => {
                                setOpenMenuId(null);
                                setSelectedPaymentId(payment.id);
                              }}
                            >
                              <Eye className="h-4 w-4" /> View details
                            </button>
                            {paid ? (
                              <button
                                type="button"
                                disabled={isDownloadingThis}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  void handleDownloadReceipt(payment);
                                }}
                              >
                                <Download className="h-4 w-4" />
                                {isDownloadingThis
                                  ? "Downloading..."
                                  : "Download receipt"}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={
                                    isPayingThis || initializeMutation.isPending
                                  }
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void handlePayWithPaystack(payment);
                                  }}
                                >
                                  <ShieldCheck className="h-4 w-4" />
                                  {isPayingThis
                                    ? "Opening..."
                                    : "Pay with Paystack"}
                                </button>
                                {payment.reference && (
                                  <button
                                    type="button"
                                    disabled={
                                      isVerifyingThis ||
                                      verifyMutation.isPending
                                    }
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      void handleVerify(payment.reference);
                                    }}
                                  >
                                    <RefreshCw
                                      className={`h-4 w-4 ${isVerifyingThis ? "animate-spin" : ""}`}
                                    />
                                    {isVerifyingThis
                                      ? "Verifying..."
                                      : "Verify payment"}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog
        open={Boolean(selectedPayment)}
        onOpenChange={(open) => {
          if (!open) setSelectedPaymentId(null);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogDescription>
              Full Paystack transaction and linked enquiry summary.
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/40 p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Amount</p>
                  <p className="text-lg font-bold text-foreground">
                    {selectedFee?.primary}
                  </p>
                  {selectedFee?.original && (
                    <p className="text-[11px] text-muted-foreground">
                      (Est. • charged {selectedFee.original})
                    </p>
                  )}
                </div>
                <StatusBadge status={selectedPayment.status} />
              </div>

              <dl className="divide-y divide-border text-xs">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Description</dt>
                  <dd className="text-right font-medium text-foreground">
                    {selectedPayment.description ||
                      cfg?.description ||
                      "Application Processing Fee"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Payment Type</dt>
                  <dd className="text-right font-medium text-foreground">
                    {paymentTypeLabel(selectedPayment)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Enquiry</dt>
                  <dd className="text-right font-mono text-foreground">
                    {selectedPayment.enquiryId ? (
                      <Link
                        to="/student/enquiries/$id"
                        params={{ id: selectedPayment.enquiryId }}
                        onClick={() => setSelectedPaymentId(null)}
                        className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                      >
                        {selectedPayment.enquiryReference || "View Enquiry"}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : (
                      (selectedPayment.enquiryReference ?? "—")
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="text-right font-mono text-foreground break-all">
                    {selectedPayment.reference || "—"}
                  </dd>
                </div>
                {selectedPayment.channel && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Channel</dt>
                    <dd className="text-right font-medium text-foreground">
                      {selectedPayment.channel}
                    </dd>
                  </div>
                )}
                {selectedPayment.gatewayResponse && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Gateway Response</dt>
                    <dd className="text-right font-medium text-foreground">
                      {selectedPayment.gatewayResponse}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Created At</dt>
                  <dd className="text-right text-foreground">
                    {formatDateTime(selectedPayment.createdAt)}
                  </dd>
                </div>
                {selectedPayment.paidAt && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Paid At</dt>
                    <dd className="text-right text-foreground">
                      {formatDateTime(selectedPayment.paidAt)}
                    </dd>
                  </div>
                )}
              </dl>

              {selectedPayment.customMessage && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold text-muted-foreground mb-1">
                    Advisor Note
                  </p>
                  <p className="text-foreground">
                    {selectedPayment.customMessage}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {selectedPaid ? (
                  <Button
                    variant="accent"
                    disabled={downloadingId === selectedPayment.id}
                    onClick={() => void handleDownloadReceipt(selectedPayment)}
                  >
                    <Download className="h-4 w-4" />
                    {downloadingId === selectedPayment.id
                      ? "Downloading..."
                      : "Download Receipt"}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="accent"
                      disabled={
                        activePayId === selectedPayment.id ||
                        initializeMutation.isPending
                      }
                      onClick={() =>
                        void handlePayWithPaystack(selectedPayment)
                      }
                    >
                      {activePayId === selectedPayment.id ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Opening...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" />
                          <span>Pay with Paystack</span>
                        </>
                      )}
                    </Button>
                    {selectedPayment.reference && (
                      <Button
                        variant="outline"
                        disabled={
                          verifyingRef === selectedPayment.reference ||
                          verifyMutation.isPending
                        }
                        onClick={() =>
                          void handleVerify(selectedPayment.reference)
                        }
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${
                            verifyingRef === selectedPayment.reference
                              ? "animate-spin"
                              : ""
                          }`}
                        />
                        {verifyingRef === selectedPayment.reference
                          ? "Verifying..."
                          : "Verify Payment"}
                      </Button>
                    )}
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => setSelectedPaymentId(null)}
                >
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
