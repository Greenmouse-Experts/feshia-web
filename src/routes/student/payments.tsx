import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { extract_message } from '@/api/client'
import {
  downloadStudentPaymentReceipt,
  useInitializeStudentPayment,
  usePaymentConfig,
  useStudentPayments,
  useVerifyStudentPayment,
} from '@/api/studentApi'
import type { StudentPayment } from '@/api/types'
import { StatCard } from '@/components/data-display/StatCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { isPaymentPaid, launchPaystackCheckout } from '@/lib/paystack'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { useAuth } from '@/store/authStore'

const paymentSearchSchema = z.object({
  reference: z.string().optional(),
  trxref: z.string().optional(),
})

export const Route = createFileRoute('/student/payments')({
  validateSearch: (search) => paymentSearchSchema.parse(search),
  component: StudentPaymentsPage,
})

function StudentPaymentsPage() {
  const { user } = useAuth()
  const { reference: searchReference, trxref: searchTrxref } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const paymentsQuery = useStudentPayments(user?.id ?? '')
  const paymentConfigQuery = usePaymentConfig(Boolean(user?.id))
  const initializeMutation = useInitializeStudentPayment(user?.id ?? '')
  const verifyMutation = useVerifyStudentPayment(user?.id ?? '')

  const [activePayId, setActivePayId] = useState<string | null>(null)
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const verifiedCallbackRef = useRef<string | null>(null)

  useEffect(() => {
    const callbackRef = searchReference || searchTrxref
    if (!callbackRef || !user?.id || verifiedCallbackRef.current === callbackRef) return
    verifiedCallbackRef.current = callbackRef

    void (async () => {
      try {
        await verifyMutation.mutateAsync(callbackRef)
        toast.success('Payment verified! Your application payment receipt is ready.')
      } catch (err) {
        toast.error(extract_message(err, 'Unable to verify Paystack payment automatically'))
      } finally {
        navigate({ search: {}, replace: true })
      }
    })()
  }, [searchReference, searchTrxref, user?.id, navigate, verifyMutation])

  const handleVerify = async (reference: string) => {
    if (!reference) return
    setVerifyingRef(reference)
    try {
      await verifyMutation.mutateAsync(reference)
      toast.success('Payment status verified!')
    } catch (err) {
      toast.error(extract_message(err, 'Payment verification failed'))
    } finally {
      setVerifyingRef(null)
    }
  }

  const handlePayWithPaystack = async (payment: StudentPayment) => {
    setActivePayId(payment.id)
    try {
      const initData = await initializeMutation.mutateAsync(payment.id)
      const ref = initData.reference || payment.reference
      const mode = await launchPaystackCheckout({
        accessCode: initData.accessCode,
        authorizationUrl: initData.authorizationUrl,
        fallbackReference: ref,
        onSuccess: (verifiedRef) => {
          void handleVerify(verifiedRef || ref)
        },
        onCancel: () => {
          toast.info('Paystack checkout closed. You can resume payment anytime.')
        },
        onError: (msg) => {
          toast.error(msg)
        },
      })
      if (mode === 'redirect') {
        toast.info('Redirecting to Paystack checkout...')
      }
    } catch (err) {
      toast.error(extract_message(err, 'Failed to initialize Paystack checkout'))
    } finally {
      setActivePayId(null)
    }
  }

  const handleDownloadReceipt = async (payment: StudentPayment) => {
    setDownloadingId(payment.id)
    try {
      await downloadStudentPaymentReceipt(payment.id, payment.reference)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to download payment receipt'))
    } finally {
      setDownloadingId(null)
    }
  }

  if (paymentsQuery.isLoading) {
    return <PageLoader label="Loading your payments..." />
  }

  const payments = paymentsQuery.data ?? []
  const paidCount = payments.filter((p) => isPaymentPaid(p.status)).length
  const pendingCount = payments.filter(
    (p) => String(p.status).toUpperCase() === 'PENDING',
  ).length
  const cfg = paymentConfigQuery.data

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
        <StatCard label="Total Invoices" value={payments.length} icon={CreditCard} />
        <StatCard label="Paid Invoices" value={paidCount} icon={CheckCircle2} />
        <StatCard label="Pending Payment" value={pendingCount} icon={Clock} />
        <StatCard
          label="Application Fee"
          value={
            cfg
              ? cfg.enabled
                ? cfg.amount > 0
                  ? formatCurrency(cfg.amount, cfg.currency)
                  : 'Pending Setup'
                : 'Disabled'
              : '—'
          }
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
                const paid = isPaymentPaid(payment.status)
                const isPayingThis = activePayId === payment.id
                const isVerifyingThis =
                  Boolean(payment.reference) && verifyingRef === payment.reference
                const isDownloadingThis = downloadingId === payment.id

                return (
                  <TableRow key={payment.id}>
                    <TableCell className="text-sm max-w-xs">
                      <p className="font-medium">
                        {payment.description || cfg?.description || 'Application Processing Fee'}
                      </p>
                      {payment.customMessage && (
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                          {payment.customMessage}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {payment.enquiryId ? (
                        <Link
                          to="/student/enquiries/$id"
                          params={{ id: payment.enquiryId }}
                          className="inline-flex items-center gap-1 font-mono font-medium text-accent hover:underline"
                        >
                          {payment.enquiryReference || 'View Enquiry'}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="font-mono text-muted-foreground">
                          {payment.enquiryReference || '—'}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold text-sm whitespace-nowrap">
                      {formatCurrency(payment.amount, payment.currency)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {payment.reference || '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(payment.paidAt ?? payment.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {paid ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isDownloadingThis}
                            onClick={() => void handleDownloadReceipt(payment)}
                          >
                            <Download className="h-3.5 w-3.5" />
                            {isDownloadingThis ? 'Downloading...' : 'Receipt'}
                          </Button>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="accent"
                              disabled={isPayingThis || initializeMutation.isPending}
                              onClick={() => void handlePayWithPaystack(payment)}
                            >
                              {isPayingThis ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Opening...
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Pay with Paystack
                                </>
                              )}
                            </Button>
                            {payment.reference && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isVerifyingThis || verifyMutation.isPending}
                                onClick={() => void handleVerify(payment.reference)}
                              >
                                <RefreshCw
                                  className={`h-3.5 w-3.5 ${isVerifyingThis ? 'animate-spin' : ''}`}
                                />
                                {isVerifyingThis ? 'Verifying...' : 'Verify'}
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
