import { useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  Search,
  Settings,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  downloadAdminPaymentReceipt,
  useAdminPaymentDetail,
  useAdminPayments,
  useAdminPaymentStats,
} from '@/api/adminApi'
import { extract_message } from '@/api/client'
import type { PaymentStatsPeriod, StudentPayment } from '@/api/types'
import { Pagination } from '@/components/data-display/Pagination'
import { StatCard } from '@/components/data-display/StatCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { isPaymentPaid } from '@/lib/paystack'
import { formatCurrency, formatDateTime } from '@/lib/utils'

const PAYMENT_STATUSES = ['ALL', 'PENDING', 'PAID', 'FAILED', 'CANCELLED'] as const

const PAYMENT_STATS_PERIODS = [
  'all_time',
  'today',
  'this_week',
  'last_7_days',
  'last_30_days',
  'this_month',
  'last_month',
  'this_year',
  'last_year',
] as const satisfies readonly PaymentStatsPeriod[]

const PAYMENT_STATS_PERIOD_LABELS: Record<PaymentStatsPeriod, string> = {
  all_time: 'All Time',
  today: 'Today',
  this_week: 'This Week',
  last_7_days: 'Last 7 Days',
  last_30_days: 'Last 30 Days',
  this_month: 'This Month',
  last_month: 'Last Month',
  this_year: 'This Year',
  last_year: 'Last Year',
}

const searchSchema = z.object({
  search: z.string().optional(),
  status: z.enum(PAYMENT_STATUSES).optional().catch('ALL'),
  period: z.enum(PAYMENT_STATS_PERIODS).optional().catch('all_time'),
  page: z.coerce.number().int().min(1).optional().catch(1),
})

export const Route = createFileRoute('/admin/payments')({
  validateSearch: (search) => searchSchema.parse(search),
  component: AdminPaymentsPage,
})

function AdminPaymentsPage() {
  const {
    search = '',
    status: statusFilter = 'ALL',
    period: statsPeriod = 'all_time',
    page = 1,
  } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const paymentsQuery = useAdminPayments({
    page,
    limit: 20,
    search,
    status: statusFilter,
  })
  const paymentStatsQuery = useAdminPaymentStats(statsPeriod)

  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const paymentDetailQuery = useAdminPaymentDetail(selectedPaymentId)

  const handleDownloadReceipt = async (payment: Pick<StudentPayment, 'id' | 'reference'>) => {
    setDownloadingId(payment.id)
    try {
      await downloadAdminPaymentReceipt(payment.id, payment.reference)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to download receipt'))
    } finally {
      setDownloadingId(null)
    }
  }

  const payments = paymentsQuery.data?.items ?? []
  const meta = paymentsQuery.data?.meta ?? {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  }
  const stats = paymentStatsQuery.data
  const growthPercent = stats?.growthPercent ?? null
  const revenueHint = stats
    ? growthPercent !== null
      ? `${growthPercent > 0 ? '+' : ''}${growthPercent.toFixed(1)}% vs previous period`
      : stats.configuredFee.enabled
        ? `Fee: ${formatCurrency(stats.configuredFee.amount, stats.configuredFee.currency)} per application`
        : 'Fee collection disabled'
    : undefined

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Receipts"
        description="Review student Paystack application processing fee transactions, inspect payment records, and download receipts."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin/settings">
              <Settings className="h-4 w-4" />
              Configure Payment Fee
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Transactions"
          value={stats?.totalTransactions ?? '—'}
          hint={stats ? `${Number(stats.paidRate.toFixed(1))}% paid rate` : undefined}
          icon={CreditCard}
        />
        <StatCard
          label="Paid"
          value={stats?.paidCount ?? '—'}
          hint={
            stats
              ? `${formatCurrency(stats.revenueAmount, stats.revenueCurrency)} collected`
              : undefined
          }
          icon={CheckCircle2}
        />
        <StatCard
          label="Pending"
          value={stats?.pendingCount ?? '—'}
          hint={
            stats
              ? `${formatCurrency(stats.outstandingAmount, stats.revenueCurrency)} outstanding`
              : undefined
          }
          icon={Clock}
        />
        <StatCard
          label="Revenue Collected"
          value={
            stats ? formatCurrency(stats.revenueAmount, stats.revenueCurrency) : '—'
          }
          hint={revenueHint}
          trendClassName={
            growthPercent !== null
              ? growthPercent >= 0
                ? 'text-emerald-600'
                : 'text-destructive'
              : undefined
          }
          icon={Wallet}
        />
      </div>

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
              })
            }}
            placeholder="Search by student, reference, or enquiry..."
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
                  status: v as (typeof PAYMENT_STATUSES)[number],
                  page: 1,
                }),
              })
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === 'ALL' ? 'All Statuses' : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-44">
          <Select
            value={statsPeriod}
            onValueChange={(v) => {
              navigate({
                search: (prev) => ({
                  ...prev,
                  period: v as (typeof PAYMENT_STATS_PERIODS)[number],
                }),
              })
            }}
          >
            <SelectTrigger aria-label="Stats period">
              <SelectValue placeholder="Stats period" />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_STATS_PERIODS.map((p) => (
                <SelectItem key={p} value={p}>
                  {PAYMENT_STATS_PERIOD_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {paymentsQuery.isLoading ? (
        <PageLoader label="Loading platform payments..." />
      ) : paymentsQuery.isError ? (
        <ErrorState
          title="Unable to load payments"
          error={paymentsQuery.error}
          onRetry={() => paymentsQuery.refetch()}
        />
      ) : payments.length === 0 ? (
        <EmptyState
          title="No payments found"
          description="Paystack invoices created for qualified student enquiries will appear here once issued."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Enquiry &amp; Description</TableHead>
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
                return (
                  <TableRow key={payment.id}>
                    <TableCell>
                      <p className="font-medium text-sm">
                        {payment.studentName ?? 'Student'}
                      </p>
                      {payment.studentEmail && (
                        <p className="text-xs text-muted-foreground">{payment.studentEmail}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      <p className="font-medium">
                        {payment.description || 'Application Processing Fee'}
                      </p>
                      {payment.enquiryReference && (
                        <p className="font-mono text-xs text-muted-foreground">
                          {payment.enquiryReference}
                        </p>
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
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedPaymentId(payment.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>
                        {paid && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={downloadingId === payment.id}
                            onClick={() => void handleDownloadReceipt(payment)}
                          >
                            <Download className="h-3.5 w-3.5" />
                            {downloadingId === payment.id ? 'Downloading...' : 'Receipt'}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <Pagination meta={meta} className="px-4 pb-4" />
        </Card>
      )}

      <Dialog
        open={Boolean(selectedPaymentId)}
        onOpenChange={(open) => {
          if (!open) setSelectedPaymentId(null)
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogDescription>
              Full Paystack transaction and linked enquiry summary.
            </DialogDescription>
          </DialogHeader>

          {paymentDetailQuery.isLoading ? (
            <PageLoader label="Loading payment details..." />
          ) : paymentDetailQuery.isError || !paymentDetailQuery.data ? (
            <ErrorState
              title="Unable to load payment details"
              error={paymentDetailQuery.error}
              onRetry={() => paymentDetailQuery.refetch()}
            />
          ) : (
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/40 p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Amount</p>
                  <p className="text-lg font-bold text-foreground">
                    {formatCurrency(
                      paymentDetailQuery.data.amount,
                      paymentDetailQuery.data.currency,
                    )}
                  </p>
                </div>
                <StatusBadge status={paymentDetailQuery.data.status} />
              </div>

              <dl className="divide-y divide-border text-xs">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Student</dt>
                  <dd className="text-right font-medium text-foreground">
                    {paymentDetailQuery.data.studentName ?? 'Student'}
                    {paymentDetailQuery.data.studentEmail
                      ? ` (${paymentDetailQuery.data.studentEmail})`
                      : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="text-right font-mono text-foreground break-all">
                    {paymentDetailQuery.data.reference || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Enquiry</dt>
                  <dd className="text-right font-mono text-foreground">
                    {paymentDetailQuery.data.enquiryReference ??
                      paymentDetailQuery.data.enquiryId ??
                      '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Description</dt>
                  <dd className="text-right font-medium text-foreground">
                    {paymentDetailQuery.data.description || 'Application Processing Fee'}
                  </dd>
                </div>
                {paymentDetailQuery.data.channel && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Channel</dt>
                    <dd className="text-right font-medium text-foreground">
                      {paymentDetailQuery.data.channel}
                    </dd>
                  </div>
                )}
                {paymentDetailQuery.data.gatewayResponse && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Gateway Response</dt>
                    <dd className="text-right font-medium text-foreground">
                      {paymentDetailQuery.data.gatewayResponse}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Created At</dt>
                  <dd className="text-right text-foreground">
                    {formatDateTime(paymentDetailQuery.data.createdAt)}
                  </dd>
                </div>
                {paymentDetailQuery.data.paidAt && (
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Paid At</dt>
                    <dd className="text-right text-foreground">
                      {formatDateTime(paymentDetailQuery.data.paidAt)}
                    </dd>
                  </div>
                )}
              </dl>

              {paymentDetailQuery.data.customMessage && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold text-muted-foreground mb-1">Advisor Note</p>
                  <p className="text-foreground">{paymentDetailQuery.data.customMessage}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                {isPaymentPaid(paymentDetailQuery.data.status) && (
                  <Button
                    variant="accent"
                    disabled={downloadingId === paymentDetailQuery.data.id}
                    onClick={() => void handleDownloadReceipt(paymentDetailQuery.data)}
                  >
                    <Download className="h-4 w-4" />
                    {downloadingId === paymentDetailQuery.data.id
                      ? 'Downloading...'
                      : 'Download Receipt'}
                  </Button>
                )}
                <Button variant="outline" onClick={() => setSelectedPaymentId(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
