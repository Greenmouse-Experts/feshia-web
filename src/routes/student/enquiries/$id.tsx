import { useEffect, useMemo, useRef, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  CreditCard,
  Download,
  GraduationCap,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/store/authStore";
import { useDisplayCurrency } from "@/store/currencyStore";
import { extract_message } from "@/api/client";
import {
  downloadStudentPaymentReceipt,
  useInitializeStudentPayment,
  usePaymentConfig,
  usePostStudentFollowUp,
  useStudentEnquiryDetail,
  useStudentPayments,
  useVerifyStudentPayment,
} from "@/api/studentApi";
import { PageLoader } from "@/components/layout/PageLoader";
import { ErrorState } from "@/components/layout/ErrorState";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  EnquiryChatThread,
  buildThreadEntries,
  type ChatMessageInput,
} from "@/components/shared/EnquiryChatThread";
import type { StudentPayment } from "@/api/types";
import { isPaymentPaid, launchPaystackCheckout } from "@/lib/paystack";
import { formatDate, formatDateTime } from "@/lib/utils";

const enquiryDetailSearchSchema = z.object({
  reference: z.string().optional(),
  trxref: z.string().optional(),
});

export const Route = createFileRoute("/student/enquiries/$id")({
  validateSearch: (search) => enquiryDetailSearchSchema.parse(search),
  component: StudentEnquiryDetailPage,
});

function StudentEnquiryDetailPage() {
  const { id } = Route.useParams();
  const { reference: searchReference, trxref: searchTrxref } =
    Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { user } = useAuth();
  const { formatFeeWithNote } = useDisplayCurrency();
  const enquiryQuery = useStudentEnquiryDetail(user?.id ?? "", id);
  const paymentConfigQuery = usePaymentConfig(Boolean(user?.id));
  const paymentsQuery = useStudentPayments(user?.id ?? "");
  const followUpMutation = usePostStudentFollowUp(user?.id ?? "", id);
  const initializePaymentMutation = useInitializeStudentPayment(user?.id ?? "");
  const verifyPaymentMutation = useVerifyStudentPayment(user?.id ?? "");

  const [isLaunchingPaystack, setIsLaunchingPaystack] = useState(false);
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const verifiedCallbackRef = useRef<string | null>(null);

  const enquiry = enquiryQuery.data?.enquiry;
  const activities = enquiryQuery.data?.activities ?? [];
  const applicationProgress = enquiryQuery.data?.applicationProgress ?? null;
  const embeddedPayment = enquiryQuery.data?.payment ?? null;

  const matchedPayment = useMemo(() => {
    if (embeddedPayment && embeddedPayment.paymentType !== "APPLICATION_FEE") {
      return embeddedPayment;
    }
    const list = paymentsQuery.data ?? [];
    const forEnquiry = list.filter(
      (item) => item.enquiryId === id && item.paymentType !== "APPLICATION_FEE",
    );
    if (forEnquiry.length === 0) return null;
    return (
      forEnquiry.find((item) => isPaymentPaid(item.status)) ?? forEnquiry[0]
    );
  }, [embeddedPayment, paymentsQuery.data, id]);

  const applicationPayment =
    enquiryQuery.data?.applicationPayment ??
    (paymentsQuery.data ?? []).find(
      (item) => item.enquiryId === id && item.paymentType === "APPLICATION_FEE",
    ) ??
    null;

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
        await verifyPaymentMutation.mutateAsync(callbackRef);
        toast.success(
          "Payment verified! Your file is ready to proceed to application review.",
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
  }, [
    searchReference,
    searchTrxref,
    user?.id,
    navigate,
    verifyPaymentMutation,
  ]);

  const threadEntries = useMemo(() => {
    if (!enquiry) return [];
    return buildThreadEntries(enquiry.message, enquiry.createdAt, activities);
  }, [enquiry, activities]);

  if (enquiryQuery.isLoading)
    return <PageLoader label="Loading enquiry conversation..." />;
  if (enquiryQuery.isError || !enquiry) {
    return (
      <ErrorState
        title="Unable to load enquiry"
        error={enquiryQuery.error}
        onRetry={() => enquiryQuery.refetch()}
        backTo="/student/enquiries"
        backLabel="Back to My Enquiries"
      />
    );
  }

  const fallbackAdvisorName = enquiry.assignedRepName ?? "FESHIA Advisor";
  const paymentConfig = paymentConfigQuery.data;
  const isQualified =
    String(enquiry.leadStatus).toUpperCase() === "QUALIFIED" ||
    enquiry.studentFacingStatus === "Qualified for Application Support";
  const isPaid = Boolean(
    matchedPayment && isPaymentPaid(matchedPayment.status),
  );
  const isApplicationFeePaid =
    Boolean(enquiryQuery.data?.isApplicationFeePaid) ||
    Boolean(applicationPayment && isPaymentPaid(applicationPayment.status));
  const showPaymentSection =
    Boolean(matchedPayment) ||
    (isQualified && (paymentConfig?.enabled ?? true));
  const showHeaderPay =
    (showPaymentSection && !isPaid) ||
    Boolean(applicationPayment && !isApplicationFeePaid);
  const headerPayTarget: StudentPayment | undefined =
    showPaymentSection && !isPaid
      ? undefined
      : (applicationPayment ?? undefined);
  const displayAmount = matchedPayment?.amount ?? paymentConfig?.amount ?? 0;
  const displayCurrency =
    matchedPayment?.currency ?? paymentConfig?.currency ?? "NGN";
  const displayFee =
    displayAmount > 0
      ? formatFeeWithNote(displayAmount, displayCurrency)
      : null;
  const applicationFee = applicationPayment
    ? formatFeeWithNote(applicationPayment.amount, applicationPayment.currency)
    : null;
  const displayDescription =
    matchedPayment?.description ??
    paymentConfig?.description ??
    "FESHIA Application Processing Fee";

  const handleVerifyPayment = async (ref: string) => {
    try {
      await verifyPaymentMutation.mutateAsync(ref);
      toast.success("Payment verified successfully!");
    } catch (err) {
      toast.error(extract_message(err, "Payment verification failed"));
    }
  };

  const handlePayWithPaystack = async (payment?: StudentPayment) => {
    if (isLaunchingPaystack || initializePaymentMutation.isPending) return;
    setIsLaunchingPaystack(true);
    try {
      let targetPayment = payment ?? matchedPayment;
      if (!targetPayment) {
        const refreshed = await paymentsQuery.refetch();
        const list = refreshed.data ?? [];
        targetPayment =
          list.find(
            (item) =>
              item.enquiryId === enquiry.id &&
              item.paymentType !== "APPLICATION_FEE",
          ) ?? null;
      }

      if (!targetPayment) {
        toast.info(
          "Your advisor has qualified this enquiry. Once your payment invoice is issued, Paystack checkout will unlock.",
        );
        return;
      }

      const initData = await initializePaymentMutation.mutateAsync({
        paymentId: targetPayment.id,
        callbackUrl: `${window.location.origin}/student/enquiries/${id}`,
      });
      const ref = initData.reference || targetPayment.reference;
      const mode = await launchPaystackCheckout({
        accessCode: initData.accessCode,
        authorizationUrl: initData.authorizationUrl,
        fallbackReference: ref,
        onSuccess: (verifiedRef) => {
          void handleVerifyPayment(verifiedRef || ref);
        },
        onCancel: () => {
          toast.info(
            "Paystack checkout closed. You can complete payment anytime.",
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
      toast.error(extract_message(err, "Failed to start Paystack payment"));
    } finally {
      setIsLaunchingPaystack(false);
    }
  };

  const handleDownloadReceipt = async (payment: StudentPayment) => {
    if (isDownloadingReceipt) return;
    setIsDownloadingReceipt(true);
    try {
      await downloadStudentPaymentReceipt(payment.id, payment.reference);
    } catch (err) {
      toast.error(extract_message(err, "Failed to download receipt"));
    } finally {
      setIsDownloadingReceipt(false);
    }
  };

  const handleSendFollowUp = async ({
    message,
    attachments,
  }: ChatMessageInput) => {
    try {
      await followUpMutation.mutateAsync({
        message: message || "Shared document attachment(s).",
        attachments,
      });
      toast.success("Follow-up message sent to your advisor");
    } catch (err) {
      toast.error(extract_message(err, "Failed to send follow-up"));
      throw err;
    }
  };

  const overviewItems = [
    { label: "Reference #", value: enquiry.referenceNumber, mono: true },
    { label: "Destination", value: enquiry.destinationCountry },
    {
      label: "Institution",
      value: enquiry.universityName ?? "Advisor to recommend",
    },
    { label: "Programme", value: enquiry.programmeInterest },
    { label: "Study Level", value: enquiry.studyLevel || "Not specified" },
    { label: "Study Intake", value: enquiry.intake ?? "Flexible" },
    { label: "Submitted", value: formatDateTime(enquiry.createdAt) },
    ...(enquiry.assignedRepName
      ? [{ label: "Assigned Advisor", value: enquiry.assignedRepName }]
      : []),
  ];

  return (
    <div className="space-y-5">
      <Link
        to="/student/enquiries"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Enquiries
      </Link>

      {applicationPayment && !isApplicationFeePaid && (
        <div className="flex flex-col gap-3 rounded-xl border border-accent/40 bg-secondary/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                University Application Fee Pending
              </p>
              <p className="text-xs text-muted-foreground">
                {applicationFee?.primary}
                {applicationFee?.original
                  ? ` (Est. • charged ${applicationFee.original})`
                  : ""}{" "}
                — complete payment via Paystack so your advisor can prepare and
                submit your application.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="accent"
            className="shrink-0"
            disabled={
              isLaunchingPaystack || initializePaymentMutation.isPending
            }
            onClick={() => void handlePayWithPaystack(applicationPayment)}
          >
            {isLaunchingPaystack || initializePaymentMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Opening...</span>
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4" />
                <span>Pay Application Fee</span>
              </>
            )}
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_360px]">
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
          meta={`${enquiry.referenceNumber}${enquiry.assignedRepName ? ` • Advisor: ${enquiry.assignedRepName}` : ""}`}
          counterpartName={fallbackAdvisorName}
          isSending={followUpMutation.isPending}
          onSendMessage={handleSendFollowUp}
          headerActions={
            <>
              {showHeaderPay && (
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  onClick={() => void handlePayWithPaystack(headerPayTarget)}
                  disabled={
                    isLaunchingPaystack || initializePaymentMutation.isPending
                  }
                >
                  {isLaunchingPaystack ||
                  initializePaymentMutation.isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Opening Paystack...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>Pay to Proceed</span>
                    </>
                  )}
                </Button>
              )}
              <StatusBadge
                status={
                  applicationProgress?.processingStatus ??
                  enquiry.studentFacingStatus
                }
                className="shrink-0"
              />
            </>
          }
        />

        {/* Side Summary Column */}
        <aside className="space-y-5">
          {showPaymentSection && (
            <Card
              className={
                isPaid
                  ? "border-emerald-200 bg-emerald-50/30"
                  : "border-accent/40 bg-secondary/40"
              }
            >
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span className="flex items-center gap-2">
                    {isPaid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <CreditCard className="h-4 w-4 text-accent" />
                    )}
                    {isPaid ? "Enquiry Fee Paid" : "Proceed to Application"}
                  </span>
                  <StatusBadge status={matchedPayment?.status ?? "PENDING"} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {matchedPayment?.customMessage ||
                    (isPaid
                      ? "Your enquiry  fee has been verified. Your advisor can now proceed with your Institution application."
                      : "Your enquiry is qualified. Complete your application processing payment via Paystack to proceed to the application stage.")}
                </p>

                <div className="rounded-lg border border-border bg-card px-3 py-2.5 space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {displayDescription}
                  </p>
                  <p className="text-lg font-bold text-foreground">
                    {displayFee
                      ? displayFee.primary
                      : "Pending fee confirmation"}
                  </p>
                  {displayFee?.original && (
                    <p className="text-[11px] text-muted-foreground">
                      (Est. • charged {displayFee.original})
                    </p>
                  )}
                  {matchedPayment?.reference && (
                    <p className="font-mono text-[11px] text-muted-foreground break-all">
                      Ref: {matchedPayment.reference}
                    </p>
                  )}
                </div>

                {isPaid ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={isDownloadingReceipt}
                    onClick={() =>
                      matchedPayment &&
                      void handleDownloadReceipt(matchedPayment)
                    }
                  >
                    <Download className="h-4 w-4" />
                    {isDownloadingReceipt
                      ? "Downloading Receipt..."
                      : "Download Payment Receipt"}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="accent"
                      className="w-full"
                      disabled={
                        isLaunchingPaystack ||
                        initializePaymentMutation.isPending
                      }
                      onClick={() => void handlePayWithPaystack()}
                    >
                      {isLaunchingPaystack ||
                      initializePaymentMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Initializing Paystack...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" />
                          Pay with Paystack to Proceed
                        </>
                      )}
                    </Button>

                    {matchedPayment?.reference ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        disabled={verifyPaymentMutation.isPending}
                        onClick={() =>
                          void handleVerifyPayment(matchedPayment.reference)
                        }
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {verifyPaymentMutation.isPending
                          ? "Verifying..."
                          : "Verify Payment Status"}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="w-full text-xs text-muted-foreground"
                        disabled={paymentsQuery.isFetching}
                        onClick={() => void paymentsQuery.refetch()}
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${paymentsQuery.isFetching ? "animate-spin" : ""}`}
                        />
                        Check for Payment Invoice
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {applicationPayment && (
            <Card
              className={
                isApplicationFeePaid
                  ? "border-emerald-200 bg-emerald-50/30"
                  : "border-accent/40 bg-secondary/40"
              }
            >
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span className="flex items-center gap-2">
                    {isApplicationFeePaid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <GraduationCap className="h-4 w-4 text-accent" />
                    )}
                    {isApplicationFeePaid
                      ? "Application Processing Fee Paid"
                      : "Application Processing Fee"}
                  </span>
                  <StatusBadge status={applicationPayment.status} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {applicationPayment.customMessage ||
                    (isApplicationFeePaid
                      ? "Your institution application fee has been verified. Your advisor can now prepare and submit your application."
                      : "Your application has been marked Qualified. Complete the university processing fee via Paystack so preparation and submission can proceed.")}
                </p>

                <div className="rounded-lg border border-border bg-card px-3 py-2.5 space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {applicationPayment.description ||
                      "FESHIA Institution Processing Fee"}
                  </p>
                  <p className="text-lg font-bold text-foreground">
                    {applicationFee?.primary}
                  </p>
                  {applicationFee?.original && (
                    <p className="text-[11px] text-muted-foreground">
                      (Est. • charged {applicationFee.original})
                    </p>
                  )}
                  {applicationPayment.reference && (
                    <p className="font-mono text-[11px] text-muted-foreground break-all">
                      Ref: {applicationPayment.reference}
                    </p>
                  )}
                </div>

                {isApplicationFeePaid ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={isDownloadingReceipt}
                    onClick={() =>
                      void handleDownloadReceipt(applicationPayment)
                    }
                  >
                    <Download className="h-4 w-4" />
                    {isDownloadingReceipt
                      ? "Downloading Receipt..."
                      : "Download Payment Receipt"}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="accent"
                      className="w-full"
                      disabled={
                        isLaunchingPaystack ||
                        initializePaymentMutation.isPending
                      }
                      onClick={() =>
                        void handlePayWithPaystack(applicationPayment)
                      }
                    >
                      {isLaunchingPaystack ||
                      initializePaymentMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Initializing Paystack...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" />
                          Pay Institution Processing Fee
                        </>
                      )}
                    </Button>

                    {applicationPayment.reference && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        disabled={verifyPaymentMutation.isPending}
                        onClick={() =>
                          void handleVerifyPayment(applicationPayment.reference)
                        }
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {verifyPaymentMutation.isPending
                          ? "Verifying..."
                          : "Verify Payment Status"}
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {!applicationPayment && applicationProgress && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-accent" />
                    University Application Fee
                  </span>
                  <StatusBadge
                    status={
                      enquiryQuery.data?.applicationPaymentStatus ??
                      "NOT_REQUESTED"
                    }
                  />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {applicationProgress.processingStatus === "Qualified"
                    ? "Your advisor has marked your application Qualified. The university application fee invoice will appear here once issued — you'll also find it under Payments."
                    : "Once your application is marked Qualified, you'll be asked to pay the university application fee here so preparation and submission can proceed."}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Enquiry Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border text-sm">
                {overviewItems.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                  >
                    <dt className="shrink-0 text-xs font-medium text-muted-foreground">
                      {item.label}
                    </dt>
                    <dd
                      className={`text-right font-medium text-foreground ${
                        item.mono ? "font-mono text-xs" : "text-xs sm:text-sm"
                      }`}
                    >
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {applicationProgress && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2">
                  <span>Application Progress</span>
                  <Compass className="h-4 w-4 text-accent" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Current Stage
                  </p>
                  <StatusBadge status={applicationProgress.processingStatus} />
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Last Updated
                  </span>
                  <span className="font-medium text-foreground">
                    {formatDateTime(applicationProgress.updatedAt)}
                  </span>
                </div>

                {applicationProgress.ownerAdminName && (
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                    <span className="font-medium text-muted-foreground">
                      Application Officer
                    </span>
                    <span className="font-medium text-foreground">
                      {applicationProgress.ownerAdminName}
                    </span>
                  </div>
                )}

                {applicationProgress.notes && (
                  <div className="space-y-1 border-t border-border pt-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Notes
                    </p>
                    <p className="text-xs leading-relaxed text-foreground">
                      {applicationProgress.notes}
                    </p>
                  </div>
                )}

                {applicationProgress.importantDates.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Important Dates
                    </p>
                    <ul className="space-y-1.5">
                      {applicationProgress.importantDates.map((item) => (
                        <li
                          key={`${item.label}-${item.date}`}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-muted-foreground">
                            {item.label}
                          </span>
                          <span className="font-medium text-foreground">
                            {formatDate(item.date)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
