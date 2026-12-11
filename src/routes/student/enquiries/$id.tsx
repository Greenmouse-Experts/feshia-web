import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  GitCommitHorizontal,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageSquare,
  Paperclip,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { useAuth } from '@/store/authStore'
import { extract_message } from '@/api/client'
import { uploadMediaFile } from '@/api/uploadsApi'
import {
  downloadStudentPaymentReceipt,
  useInitializeStudentPayment,
  usePaymentConfig,
  usePostStudentFollowUp,
  useStudentEnquiryDetail,
  useStudentPayments,
  useVerifyStudentPayment,
} from '@/api/studentApi'
import type { ActivityAttachment, ActivityType, LeadActivity } from '@/api/types'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { isPaymentPaid, launchPaystackCheckout } from '@/lib/paystack'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'

const enquiryDetailSearchSchema = z.object({
  reference: z.string().optional(),
  trxref: z.string().optional(),
})

export const Route = createFileRoute('/student/enquiries/$id')({
  validateSearch: (search) => enquiryDetailSearchSchema.parse(search),
  component: StudentEnquiryDetailPage,
})

const ADVISOR_TYPE_META: Record<
  Exclude<ActivityType, 'STATUS_CHANGE' | 'STUDENT_FOLLOWUP'>,
  { label: string; icon: LucideIcon; pillClass: string }
> = {
  CALL: { label: 'Call', icon: Phone, pillClass: 'bg-emerald-600 text-white' },
  EMAIL: { label: 'Email', icon: Mail, pillClass: 'bg-sky-600 text-white' },
  MEETING: { label: 'Meeting', icon: Calendar, pillClass: 'bg-violet-600 text-white' },
  NOTE: { label: 'Note', icon: FileText, pillClass: 'bg-amber-400 text-amber-950' },
}

interface ThreadEntry {
  id: string
  type: ActivityType
  notes: string
  attachments?: ActivityAttachment[]
  createdAt: string
  adminName: string | null
  isInitialEnquiry?: boolean
}

function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function AttachmentList({
  attachments,
  variant = 'default',
}: {
  attachments?: ActivityAttachment[]
  variant?: 'default' | 'inverse'
}) {
  if (!attachments || attachments.length === 0) return null
  const inverse = variant === 'inverse'
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {attachments.map((att, idx) => {
        const isImage = Boolean(att.mimeType?.startsWith('image/'))
        const Icon = isImage ? ImageIcon : FileText
        const sizeLabel = formatFileSize(att.size)
        return (
          <a
            key={`${att.url}-${idx}`}
            href={att.url}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
              inverse
                ? 'border-white/40 bg-white/15 text-white hover:border-white/70 hover:bg-white/25'
                : 'border-border bg-background/80 text-foreground hover:border-accent/60 hover:bg-background'
            }`}
          >
            <Icon className={`h-3.5 w-3.5 shrink-0 ${inverse ? 'text-white' : 'text-accent'}`} />
            <span className="truncate max-w-[180px] font-medium">{att.name}</span>
            {sizeLabel && (
              <span
                className={`shrink-0 text-[10px] ${inverse ? 'text-white/75' : 'text-muted-foreground'}`}
              >
                ({sizeLabel})
              </span>
            )}
            <ExternalLink
              className={`h-3 w-3 shrink-0 ${inverse ? 'text-white/75' : 'text-muted-foreground'}`}
            />
          </a>
        )
      })}
    </div>
  )
}

function formatMessageDateTime(dateStr: string): string {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function formatChatDayHeader(dateStr: string): string {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr

  const formatted = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)

  const todayKey = getDateKey(new Date().toISOString())
  const yesterdayKey = getDateKey(new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
  const targetKey = getDateKey(dateStr)

  if (targetKey === todayKey) return `Today · ${formatted}`
  if (targetKey === yesterdayKey) return `Yesterday · ${formatted}`
  return formatted
}

function getDateKey(dateStr: string): string {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'FA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function SystemStatusPill({ entry }: { entry: ThreadEntry }) {
  return (
    <div className="flex justify-center py-1">
      <div className="inline-flex max-w-[92%] flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-amber-500 bg-amber-400 px-3.5 py-1.5 text-xs text-amber-950 shadow-md shadow-amber-500/25">
        <GitCommitHorizontal className="h-3.5 w-3.5 shrink-0 text-amber-950" />
        <span className="font-semibold">{entry.notes}</span>
        <span className="shrink-0 tabular-nums text-[11px] text-amber-900/75">
          {formatMessageDateTime(entry.createdAt)}
        </span>
      </div>
    </div>
  )
}

function StudentMessageBubble({ entry }: { entry: ThreadEntry }) {
  return (
    <div className="flex items-start justify-end gap-2.5">
      <div className="flex min-w-0 max-w-[85%] flex-col items-end sm:max-w-[75%]">
        <div className="mb-1 flex flex-wrap items-center justify-end gap-2 px-1 text-[11px] text-muted-foreground">
          {entry.isInitialEnquiry && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground shadow-sm">
              Initial enquiry
            </span>
          )}
          <span className="font-bold text-accent">You</span>
          <span className="tabular-nums">{formatMessageDateTime(entry.createdAt)}</span>
        </div>
        <div className="w-fit max-w-full rounded-2xl rounded-br-sm border border-pink-700/40 bg-gradient-to-br from-pink-600 to-pink-800 px-4 py-3 text-sm leading-relaxed text-white shadow-md shadow-pink-600/30">
          {entry.notes && <p className="whitespace-pre-wrap break-words">{entry.notes}</p>}
          <AttachmentList attachments={entry.attachments} variant="inverse" />
        </div>
      </div>
      <div
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-600 to-pink-800 text-white shadow-md shadow-pink-600/30 ring-2 ring-pink-600/15"
        aria-hidden="true"
      >
        <User className="h-4 w-4" />
      </div>
    </div>
  )
}

function AdvisorMessageBubble({
  entry,
  fallbackAdvisorName,
}: {
  entry: ThreadEntry
  fallbackAdvisorName: string
}) {
  const advisorName = entry.adminName ?? fallbackAdvisorName
  const meta =
    ADVISOR_TYPE_META[entry.type as keyof typeof ADVISOR_TYPE_META] ?? ADVISOR_TYPE_META.NOTE
  const TypeIcon = meta.icon

  return (
    <div className="flex max-w-[88%] items-start gap-2.5 sm:max-w-[78%]">
      <div
        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-zinc-600 text-[11px] font-bold text-primary-foreground shadow-md ring-2 ring-primary/15"
        aria-hidden="true"
      >
        {getInitials(advisorName)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-1.5 px-0.5 text-[11px] text-muted-foreground">
          <span className="font-bold text-foreground">{advisorName}</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm ${meta.pillClass}`}
          >
            <TypeIcon className="h-3 w-3" />
            {meta.label}
          </span>
          <span className="tabular-nums">{formatMessageDateTime(entry.createdAt)}</span>
        </div>
        <div className="rounded-2xl rounded-tl-sm border border-primary bg-primary px-4 py-3 text-sm leading-relaxed text-white shadow-md shadow-primary/25">
          {entry.notes && <p className="whitespace-pre-wrap break-words">{entry.notes}</p>}
          <AttachmentList attachments={entry.attachments} variant="inverse" />
        </div>
      </div>
    </div>
  )
}

function buildThreadEntries(
  enquiryMessage: string,
  enquiryCreatedAt: string,
  activities: LeadActivity[],
): ThreadEntry[] {
  const trimmedInitial = enquiryMessage.trim()
  const hasInitialActivity =
    trimmedInitial.length > 0 &&
    activities.some(
      (act) => act.type === 'STUDENT_FOLLOWUP' && act.notes.trim() === trimmedInitial,
    )

  const entries: ThreadEntry[] = []
  if (trimmedInitial && !hasInitialActivity) {
    entries.push({
      id: 'initial-enquiry',
      type: 'STUDENT_FOLLOWUP',
      notes: trimmedInitial,
      createdAt: enquiryCreatedAt,
      adminName: null,
      isInitialEnquiry: true,
    })
  }

  for (const act of activities) {
    entries.push({
      id: act.id,
      type: act.type,
      notes: act.notes,
      attachments: act.attachments,
      createdAt: act.createdAt,
      adminName: act.adminName,
    })
  }

  return [...entries].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime()
    const timeB = new Date(b.createdAt).getTime()
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) return 0
    return timeB - timeA
  })
}

function StudentEnquiryDetailPage() {
  const { id } = Route.useParams()
  const { reference: searchReference, trxref: searchTrxref } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const { user } = useAuth()
  const enquiryQuery = useStudentEnquiryDetail(user?.id ?? '', id)
  const paymentConfigQuery = usePaymentConfig(Boolean(user?.id))
  const paymentsQuery = useStudentPayments(user?.id ?? '')
  const followUpMutation = usePostStudentFollowUp(user?.id ?? '', id)
  const initializePaymentMutation = useInitializeStudentPayment(user?.id ?? '')
  const verifyPaymentMutation = useVerifyStudentPayment(user?.id ?? '')

  const [message, setMessage] = useState('')
  const [attachments, setAttachments] = useState<ActivityAttachment[]>([])
  const [uploadingCount, setUploadingCount] = useState(0)
  const [isLaunchingPaystack, setIsLaunchingPaystack] = useState(false)
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const threadScrollRef = useRef<HTMLDivElement>(null)
  const hasInitializedScrollRef = useRef(false)
  const prevEntryCountRef = useRef(0)
  const verifiedCallbackRef = useRef<string | null>(null)

  const enquiry = enquiryQuery.data?.enquiry
  const activities = enquiryQuery.data?.activities ?? []
  const applicationProgress = enquiryQuery.data?.applicationProgress ?? null
  const embeddedPayment = enquiryQuery.data?.payment ?? null

  const matchedPayment = useMemo(() => {
    if (embeddedPayment) return embeddedPayment
    const list = paymentsQuery.data ?? []
    const forEnquiry = list.filter((item) => item.enquiryId === id)
    if (forEnquiry.length === 0) return null
    return (
      forEnquiry.find((item) => isPaymentPaid(item.status)) ?? forEnquiry[0]
    )
  }, [embeddedPayment, paymentsQuery.data, id])

  useEffect(() => {
    const callbackRef = searchReference || searchTrxref
    if (!callbackRef || !user?.id || verifiedCallbackRef.current === callbackRef) return
    verifiedCallbackRef.current = callbackRef

    void (async () => {
      try {
        await verifyPaymentMutation.mutateAsync(callbackRef)
        toast.success('Payment verified! Your file is ready to proceed to application review.')
      } catch (err) {
        toast.error(extract_message(err, 'Unable to verify Paystack payment automatically'))
      } finally {
        navigate({ search: {}, replace: true })
      }
    })()
  }, [searchReference, searchTrxref, user?.id, navigate, verifyPaymentMutation])

  const threadEntries = useMemo(() => {
    if (!enquiry) return []
    return buildThreadEntries(enquiry.message, enquiry.createdAt, activities)
  }, [enquiry, activities])

  useEffect(() => {
    hasInitializedScrollRef.current = false
    prevEntryCountRef.current = 0
  }, [id])

  useEffect(() => {
    if (threadEntries.length === 0) return
    if (!hasInitializedScrollRef.current) {
      threadScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' })
      hasInitializedScrollRef.current = true
      prevEntryCountRef.current = threadEntries.length
      return
    }
    if (threadEntries.length > prevEntryCountRef.current) {
      threadScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      prevEntryCountRef.current = threadEntries.length
    }
  }, [threadEntries.length])

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`
  }

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length === 0) return

    setUploadingCount((c) => c + files.length)
    try {
      const results = await Promise.allSettled(
        files.map(async (file) => {
          const uploaded = await uploadMediaFile(file, {
            folder: 'documents',
            resourceType: 'auto',
          })
          return {
            url: uploaded.secure_url,
            name: file.name,
            mimeType: file.type || undefined,
            size: file.size || uploaded.bytes || undefined,
          } satisfies ActivityAttachment
        }),
      )

      const succeeded: ActivityAttachment[] = []
      let failed = 0
      for (const r of results) {
        if (r.status === 'fulfilled') {
          succeeded.push(r.value)
        } else {
          failed += 1
        }
      }

      if (succeeded.length > 0) {
        setAttachments((prev) => [...prev, ...succeeded])
      }
      if (failed > 0) {
        toast.error(`${failed} file${failed > 1 ? 's' : ''} failed to upload. Please try again.`)
      }
    } finally {
      setUploadingCount((c) => Math.max(0, c - files.length))
    }
  }

  const sendFollowUp = async () => {
    const trimmed = message.trim()
    if ((!trimmed && attachments.length === 0) || followUpMutation.isPending || uploadingCount > 0) {
      return
    }
    try {
      await followUpMutation.mutateAsync({
        message: trimmed || 'Shared document attachment(s).',
        attachments,
      })
      setMessage('')
      setAttachments([])
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
      }
      toast.success('Follow-up message sent to your advisor')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to send follow-up'))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendFollowUp()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void sendFollowUp()
    }
  }

  if (enquiryQuery.isLoading) return <PageLoader label="Loading enquiry conversation..." />
  if (enquiryQuery.isError || !enquiry) {
    return (
      <ErrorState
        title="Unable to load enquiry"
        error={enquiryQuery.error}
        onRetry={() => enquiryQuery.refetch()}
        backTo="/student/enquiries"
        backLabel="Back to My Enquiries"
      />
    )
  }

  const fallbackAdvisorName = enquiry.assignedRepName ?? 'FESHIA Advisor'
  const paymentConfig = paymentConfigQuery.data
  const isQualified =
    String(enquiry.leadStatus).toUpperCase() === 'QUALIFIED' ||
    enquiry.studentFacingStatus === 'Qualified for Application Support'
  const isPaid = Boolean(matchedPayment && isPaymentPaid(matchedPayment.status))
  const showPaymentSection =
    Boolean(matchedPayment) ||
    (isQualified && (paymentConfig?.enabled ?? true))
  const displayAmount = matchedPayment?.amount ?? paymentConfig?.amount ?? 0
  const displayCurrency = matchedPayment?.currency ?? paymentConfig?.currency ?? 'NGN'
  const displayDescription =
    matchedPayment?.description ??
    paymentConfig?.description ??
    'FESHIA Application Processing Fee'

  const handleVerifyPayment = async (ref: string) => {
    try {
      await verifyPaymentMutation.mutateAsync(ref)
      toast.success('Payment verified successfully!')
    } catch (err) {
      toast.error(extract_message(err, 'Payment verification failed'))
    }
  }

  const handlePayWithPaystack = async () => {
    if (isLaunchingPaystack || initializePaymentMutation.isPending) return
    setIsLaunchingPaystack(true)
    try {
      let targetPayment = matchedPayment
      if (!targetPayment) {
        const refreshed = await paymentsQuery.refetch()
        const list = refreshed.data ?? []
        targetPayment = list.find((item) => item.enquiryId === enquiry.id) ?? null
      }

      if (!targetPayment) {
        toast.info(
          'Your advisor has qualified this enquiry. Once your payment invoice is issued, Paystack checkout will unlock.',
        )
        return
      }

      const initData = await initializePaymentMutation.mutateAsync(targetPayment.id)
      const ref = initData.reference || targetPayment.reference
      const mode = await launchPaystackCheckout({
        accessCode: initData.accessCode,
        authorizationUrl: initData.authorizationUrl,
        fallbackReference: ref,
        onSuccess: (verifiedRef) => {
          void handleVerifyPayment(verifiedRef || ref)
        },
        onCancel: () => {
          toast.info('Paystack checkout closed. You can complete payment anytime.')
        },
        onError: (msg) => {
          toast.error(msg)
        },
      })
      if (mode === 'redirect') {
        toast.info('Redirecting to Paystack checkout...')
      }
    } catch (err) {
      toast.error(extract_message(err, 'Failed to start Paystack payment'))
    } finally {
      setIsLaunchingPaystack(false)
    }
  }

  const handleDownloadReceipt = async () => {
    if (!matchedPayment || isDownloadingReceipt) return
    setIsDownloadingReceipt(true)
    try {
      await downloadStudentPaymentReceipt(matchedPayment.id, matchedPayment.reference)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to download receipt'))
    } finally {
      setIsDownloadingReceipt(false)
    }
  }

  const overviewItems = [
    { label: 'Reference #', value: enquiry.referenceNumber, mono: true },
    { label: 'Destination', value: enquiry.destinationCountry },
    { label: 'Institution', value: enquiry.universityName ?? 'Advisor to recommend' },
    { label: 'Programme', value: enquiry.programmeInterest },
    { label: 'Study Level', value: enquiry.studyLevel || 'Not specified' },
    { label: 'Target Intake', value: enquiry.intake ?? 'Flexible' },
    { label: 'Submitted', value: formatDateTime(enquiry.createdAt) },
    ...(enquiry.assignedRepName
      ? [{ label: 'Assigned Advisor', value: enquiry.assignedRepName }]
      : []),
  ]

  return (
    <div className="space-y-5">
      <Link
        to="/student/enquiries"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Enquiries
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Advisor Chat Thread */}
        <Card className="flex h-[620px] flex-col overflow-hidden lg:h-[calc(100vh-11.5rem)] lg:min-h-[560px] lg:max-h-[820px]">
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-600 to-pink-800 text-white shadow-md shadow-pink-600/30">
                <MessageSquare className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {enquiry.referenceNumber}
                  {enquiry.assignedRepName ? ` • Advisor: ${enquiry.assignedRepName}` : ''}
                </p>
                <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
                  {enquiry.universityName ?? enquiry.destinationCountry}
                </h1>
                <p className="truncate text-xs text-muted-foreground sm:text-sm">
                  {[enquiry.programmeInterest, enquiry.studyLevel, enquiry.intake]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {showPaymentSection && !isPaid && (
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  onClick={() => void handlePayWithPaystack()}
                  disabled={isLaunchingPaystack || initializePaymentMutation.isPending}
                >
                  {isLaunchingPaystack || initializePaymentMutation.isPending ? (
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
                status={applicationProgress?.processingStatus ?? enquiry.studentFacingStatus}
                className="shrink-0"
              />
            </div>
          </header>

          <div
            ref={threadScrollRef}
            className="flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-secondary/80 via-background to-background px-4 py-5 sm:px-6"
            role="log"
            aria-label="Advisor conversation"
          >
            {threadEntries.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-pink-600 to-pink-800 text-white shadow-md shadow-pink-600/30">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-foreground">No updates yet</p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Send a follow-up message below to connect directly with your FESHIA advisor.
                </p>
              </div>
            ) : (
              threadEntries.map((entry, idx) => {
                const currentDay = getDateKey(entry.createdAt)
                const prevDay = idx > 0 ? getDateKey(threadEntries[idx - 1].createdAt) : null
                const showDateDivider = currentDay !== prevDay

                return (
                  <div key={entry.id} className="space-y-3">
                    {showDateDivider && (
                      <div className="flex justify-center py-1">
                        <span className="rounded-full bg-primary px-3.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-sm">
                          {formatChatDayHeader(entry.createdAt)}
                        </span>
                      </div>
                    )}
                    {entry.type === 'STATUS_CHANGE' ? (
                      <SystemStatusPill entry={entry} />
                    ) : entry.type === 'STUDENT_FOLLOWUP' ? (
                      <StudentMessageBubble entry={entry} />
                    ) : (
                      <AdvisorMessageBubble
                        entry={entry}
                        fallbackAdvisorName={fallbackAdvisorName}
                      />
                    )}
                  </div>
                )
              })
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="shrink-0 border-t border-border bg-card p-3 sm:p-4"
          >
            {attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {attachments.map((att, idx) => (
                  <span
                    key={`${att.url}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="max-w-[160px] truncate font-medium">{att.name}</span>
                    {att.size ? (
                      <span className="text-[10px] text-muted-foreground">
                        ({formatFileSize(att.size)})
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${att.name}`}
                      className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2 rounded-xl border border-input bg-background px-3 py-2 shadow-sm transition-shadow focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx,.txt,.csv"
                className="hidden"
                onChange={(e) => void handleFilesSelected(e)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={followUpMutation.isPending || uploadingCount > 0}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach documents or images"
                title="Attach documents or images"
                className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
              >
                {uploadingCount > 0 ? (
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                ) : (
                  <Paperclip className="h-4 w-4" />
                )}
              </Button>
              <textarea
                ref={textareaRef}
                rows={1}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value)
                  resizeTextarea(e.target)
                }}
                onKeyDown={handleKeyDown}
                disabled={followUpMutation.isPending}
                aria-label="Follow-up message"
                placeholder="Write a follow-up message or attach documents..."
                className="max-h-36 min-h-[24px] flex-1 resize-none bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
              <Button
                type="submit"
                variant="accent"
                size="sm"
                disabled={
                  (!message.trim() && attachments.length === 0) ||
                  followUpMutation.isPending ||
                  uploadingCount > 0
                }
                aria-label="Send follow-up message"
                className="h-9 shrink-0 rounded-lg px-3.5"
              >
                {followUpMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send</span>
                  </>
                )}
              </Button>
            </div>
            <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">
              {uploadingCount > 0
                ? `Uploading ${uploadingCount} file${uploadingCount > 1 ? 's' : ''}...`
                : 'Attach PDFs, Word docs, or images • Enter to send, Shift+Enter for new line'}
            </p>
          </form>
        </Card>

        {/* Side Summary Column */}
        <aside className="space-y-5">
          {showPaymentSection && (
            <Card className={isPaid ? 'border-emerald-200 bg-emerald-50/30' : 'border-accent/40 bg-secondary/40'}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span className="flex items-center gap-2">
                    {isPaid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <CreditCard className="h-4 w-4 text-accent" />
                    )}
                    {isPaid ? 'Application Fee Paid' : 'Proceed to Application'}
                  </span>
                  <StatusBadge status={matchedPayment?.status ?? 'PENDING'} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {matchedPayment?.customMessage ||
                    (isPaid
                      ? 'Your application processing fee has been verified. Your advisor can now proceed with your university application.'
                      : 'Your enquiry is qualified. Complete your application processing payment via Paystack to proceed to the application stage.')}
                </p>

                <div className="rounded-lg border border-border bg-card px-3 py-2.5 space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {displayDescription}
                  </p>
                  <p className="text-lg font-bold text-foreground">
                    {displayAmount > 0
                      ? formatCurrency(displayAmount, displayCurrency)
                      : 'Pending fee confirmation'}
                  </p>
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
                    onClick={() => void handleDownloadReceipt()}
                  >
                    <Download className="h-4 w-4" />
                    {isDownloadingReceipt ? 'Downloading Receipt...' : 'Download Payment Receipt'}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="accent"
                      className="w-full"
                      disabled={isLaunchingPaystack || initializePaymentMutation.isPending}
                      onClick={() => void handlePayWithPaystack()}
                    >
                      {isLaunchingPaystack || initializePaymentMutation.isPending ? (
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
                        onClick={() => void handleVerifyPayment(matchedPayment.reference)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {verifyPaymentMutation.isPending ? 'Verifying...' : 'Verify Payment Status'}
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
                        <RefreshCw className={`h-3.5 w-3.5 ${paymentsQuery.isFetching ? 'animate-spin' : ''}`} />
                        Check for Payment Invoice
                      </Button>
                    )}
                  </div>
                )}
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
                  <div key={item.label} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="shrink-0 text-xs font-medium text-muted-foreground">
                      {item.label}
                    </dt>
                    <dd
                      className={`text-right font-medium text-foreground ${
                        item.mono ? 'font-mono text-xs' : 'text-xs sm:text-sm'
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
                  <p className="text-xs font-medium text-muted-foreground">Current Stage</p>
                  <StatusBadge status={applicationProgress.processingStatus} />
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                  <span className="font-medium text-muted-foreground">Last Updated</span>
                  <span className="font-medium text-foreground">
                    {formatDateTime(applicationProgress.updatedAt)}
                  </span>
                </div>

                {applicationProgress.ownerAdminName && (
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                    <span className="font-medium text-muted-foreground">Application Officer</span>
                    <span className="font-medium text-foreground">
                      {applicationProgress.ownerAdminName}
                    </span>
                  </div>
                )}

                {applicationProgress.notes && (
                  <div className="space-y-1 border-t border-border pt-3">
                    <p className="text-xs font-medium text-muted-foreground">Notes</p>
                    <p className="text-xs leading-relaxed text-foreground">
                      {applicationProgress.notes}
                    </p>
                  </div>
                )}

                {applicationProgress.importantDates.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-medium text-muted-foreground">Important Dates</p>
                    <ul className="space-y-1.5">
                      {applicationProgress.importantDates.map((item) => (
                        <li
                          key={`${item.label}-${item.date}`}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-muted-foreground">{item.label}</span>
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
  )
}
