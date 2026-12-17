import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, extractPaginationMeta, extract_message, unwrapEnvelope } from './client'
import { normalizePaymentRecord, type RawPaymentRecord } from './studentApi'
import { isPaymentPaid } from '@/lib/paystack'
import type {
  ActivityAttachment,
  ActivityType,
  ApplicationProcessingStatus,
  ApplicationRecord,
  ApplicationStageItem,
  Enquiry,
  LeadActivity,
  ProspectTransfer,
} from './types'

export const applicationsKeys = {
  all: ['applications'] as const,
  stats: ['applications', 'stats'] as const,
  stages: ['applications', 'stages'] as const,
  list: (filters?: { status?: string; search?: string; page?: number; limit?: number }) =>
    ['applications', 'list', filters] as const,
  detail: (id: string) => ['applications', 'detail', id] as const,
}

export const DEFAULT_APPLICATION_STAGES: ApplicationStageItem[] = [
  { value: 'HANDOVER_ACCEPTED', label: 'Handover Accepted', order: 1 },
  { value: 'INITIAL_CONSULTATION', label: 'Initial Consultation', order: 2 },
  { value: 'DOCUMENTS_REQUESTED', label: 'Documents Requested', order: 3 },
  { value: 'DOCUMENTS_RECEIVED', label: 'Documents Received', order: 4 },
  { value: 'QUALIFIED', label: 'Qualified', order: 5 },
  { value: 'APPLICATION_PREPARATION', label: 'Application Preparation', order: 6 },
  { value: 'APPLICATION_SUBMITTED', label: 'Application Submitted', order: 7 },
  { value: 'AWAITING_INSTITUTION_DECISION', label: 'Awaiting Institution Decision', order: 8 },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', order: 9 },
  { value: 'TUITION_DEPOSIT_PAID', label: 'Tuition Deposit Paid', order: 10 },
  { value: 'ADDITIONAL_REQUIREMENTS_PENDING', label: 'Additional Requirements Pending', order: 11 },
  { value: 'VISA_SUBMITTED', label: 'Visa Submitted', order: 12 },
  { value: 'VISA_GRANTED', label: 'Visa Granted', order: 13 },
  { value: 'VISA_REJECTION', label: 'Visa Rejection', order: 14 },
  { value: 'PREDEPARTURE_BRIEFING', label: 'Predeparture Briefing', order: 15 },
  { value: 'ADMISSION_COMPLETED', label: 'Admission Completed', order: 16 },
  { value: 'RE_APPLICATION', label: 'Re-application', order: 17 },
  { value: 'CLOSED', label: 'Closed', order: 18 },
]

export const APP_STATUS_TO_API: Record<string, string> = {
  ...Object.fromEntries(DEFAULT_APPLICATION_STAGES.map((s) => [s.label, s.value])),
  // Legacy aliases retained for existing records
  'Visa Guidance': 'VISA_GUIDANCE',
  'Not Proceeding': 'NOT_PROCEEDING',
}

export const APP_STATUS_FROM_API: Record<string, ApplicationProcessingStatus> = Object.fromEntries(
  Object.entries(APP_STATUS_TO_API).map(([label, code]) => [code, label as ApplicationProcessingStatus]),
) as Record<string, ApplicationProcessingStatus>

export function normalizeApplicationStatusLabel(rawStatus?: string | null): string | null {
  if (!rawStatus) return null
  const trimmed = rawStatus.trim()
  if (!trimmed) return null
  return APP_STATUS_FROM_API[trimmed] ?? trimmed
}

export function useApplicationStages() {
  return useQuery({
    queryKey: applicationsKeys.stages,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/applications/stages')
        const raw = unwrapEnvelope<ApplicationStageItem[]>(res.data)
        if (!Array.isArray(raw) || raw.length === 0) {
          return DEFAULT_APPLICATION_STAGES
        }
        const sorted = [...raw].sort((a, b) => a.order - b.order)
        for (const stage of sorted) {
          if (stage.label && stage.value) {
            APP_STATUS_TO_API[stage.label] = stage.value
            APP_STATUS_FROM_API[stage.value] = stage.label
          }
        }
        return sorted
      } catch {
        return DEFAULT_APPLICATION_STAGES
      }
    },
    placeholderData: DEFAULT_APPLICATION_STAGES,
    staleTime: 5 * 60 * 1000,
  })
}

type RawApplicationActivity = LeadActivity & { admin?: { name?: string | null } | null }
type RawApplicationEnquiry = Enquiry & { university?: { name?: string | null } | null }
type RawApplicationTransfer = ProspectTransfer & {
  fromRep?: { name?: string | null } | null
  toAppAdmin?: { name?: string | null } | null
}
type RawApplicationRecord = Omit<
  ApplicationRecord,
  'applicationPayment' | 'applicationPaymentStatus' | 'isApplicationFeePaid'
> & {
  ownerAdmin?: { name?: string | null } | null
  enquiry?: RawApplicationEnquiry
  activities?: RawApplicationActivity[]
  transfer?: RawApplicationTransfer | null
  transfers?: RawApplicationTransfer[]
  applicationPaymentStatus?: string | null
  isApplicationFeePaid?: boolean
  applicationPayment?: RawPaymentRecord | null
}

function normalizeImportantDates(
  raw: unknown,
): { label: string; date: string }[] {
  if (Array.isArray(raw)) return raw
  if (raw && typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>)
      .filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
      .map(([label, date]) => ({ label, date: String(date) }))
  }
  return []
}

function normalizeApplicationEnquiry(enq: RawApplicationEnquiry): Enquiry {
  return {
    ...enq,
    universityName: enq.universityName ?? enq.university?.name ?? null,
  }
}

function normalizeTransfer(
  transfer?: RawApplicationTransfer | null,
): ProspectTransfer | null {
  if (!transfer) return null
  return {
    ...transfer,
    fromRepName: transfer.fromRepName ?? transfer.fromRep?.name ?? 'Customer Rep',
    toAppAdminName: transfer.toAppAdminName ?? transfer.toAppAdmin?.name ?? 'Application Admin',
  }
}

function normalizeApplicationRecord(app: RawApplicationRecord): ApplicationRecord {
  const applicationPayment = app.applicationPayment
    ? normalizePaymentRecord(app.applicationPayment)
    : null
  return {
    ...app,
    ownerAdminName: app.ownerAdminName ?? app.ownerAdmin?.name ?? 'Assigned Officer',
    processingStatus: APP_STATUS_FROM_API[app.processingStatus] ?? app.processingStatus,
    importantDates: normalizeImportantDates(app.importantDates),
    internalNotes: app.internalNotes ?? '',
    applicationPayment,
    applicationPaymentStatus:
      app.applicationPaymentStatus ?? applicationPayment?.status ?? 'NOT_REQUESTED',
    isApplicationFeePaid:
      app.isApplicationFeePaid ??
      (applicationPayment ? isPaymentPaid(applicationPayment.status) : false),
  }
}

export function useApplicationsStats() {
  return useQuery({
    queryKey: applicationsKeys.stats,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/applications/stats')
        const raw = unwrapEnvelope<{
          pendingHandovers?: number
          acceptedHandovers?: number
          activeProcessing?: number
          completed?: number
          totalApplications?: number
          byStatus?: Record<string, number>
        }>(res.data)
        const byStatus = raw.byStatus ?? {}
        const completed =
          raw.completed ??
          byStatus.ADMISSION_COMPLETED ??
          byStatus['Admission Completed'] ??
          0
        const closed =
          (byStatus.CLOSED ?? byStatus.Closed ?? 0) +
          (byStatus.NOT_PROCEEDING ?? byStatus['Not Proceeding'] ?? 0)
        const totalApps = raw.totalApplications ?? raw.acceptedHandovers ?? 0
        return {
          pendingHandovers: raw.pendingHandovers ?? 0,
          acceptedHandovers: raw.acceptedHandovers ?? totalApps,
          activeProcessing: raw.activeProcessing ?? Math.max(0, totalApps - completed - closed),
          completed,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load application statistics'))
      }
    },
  })
}

export function useApplicationsList(filters?: {
  status?: string
  search?: string
  page?: number
  limit?: number
}) {
  const page = filters?.page && filters.page >= 1 ? filters.page : 1
  const limit = filters?.limit && filters.limit >= 1 ? filters.limit : 20
  return useQuery({
    queryKey: applicationsKeys.list({ ...filters, page, limit }),
    queryFn: async () => {
      try {
        const [handoverRes, appsRes] = await Promise.all([
          apiClient.get('/applications', { params: { pendingHandovers: true } }),
          apiClient.get('/applications', {
            params: {
              status:
                filters?.status && filters.status !== 'ALL'
                  ? (APP_STATUS_TO_API[filters.status] ?? filters.status)
                  : undefined,
              search: filters?.search?.trim() || undefined,
              page,
              limit,
            },
          }),
        ])
        const rawPending = unwrapEnvelope<
          Array<
            | { transfer: RawApplicationTransfer; enquiry: RawApplicationEnquiry }
            | (RawApplicationTransfer & { enquiry?: RawApplicationEnquiry })
          >
        >(handoverRes.data)
        const rawRecords = unwrapEnvelope<
          Array<
            | ({
                application: RawApplicationRecord
                enquiry: RawApplicationEnquiry
              } & Partial<RawApplicationRecord>)
            | (RawApplicationRecord & { enquiry?: RawApplicationEnquiry })
          >
        >(appsRes.data)

        const pendingTransfers = (Array.isArray(rawPending) ? rawPending : [])
          .map((item) => {
            if ('transfer' in item && item.transfer && item.enquiry) {
              const t = normalizeTransfer(item.transfer)
              return t ? { transfer: t, enquiry: normalizeApplicationEnquiry(item.enquiry) } : null
            }
            const flat = item as RawApplicationTransfer & { enquiry?: RawApplicationEnquiry }
            if (flat.enquiry) {
              const t = normalizeTransfer(flat)
              return t ? { transfer: t, enquiry: normalizeApplicationEnquiry(flat.enquiry) } : null
            }
            return null
          })
          .filter((x): x is { transfer: ProspectTransfer; enquiry: Enquiry } => Boolean(x))

        const records = (Array.isArray(rawRecords) ? rawRecords : [])
          .map((item) =>
            'application' in item && item.application
              ? {
                  application: normalizeApplicationRecord({
                    ...item.application,
                    applicationPaymentStatus:
                      item.applicationPaymentStatus ??
                      item.application.applicationPaymentStatus,
                    isApplicationFeePaid:
                      item.isApplicationFeePaid ??
                      item.application.isApplicationFeePaid,
                    applicationPayment:
                      item.applicationPayment ?? item.application.applicationPayment,
                  }),
                  enquiry: normalizeApplicationEnquiry(item.enquiry),
                }
              : item.enquiry
                ? {
                    application: normalizeApplicationRecord(item as RawApplicationRecord),
                    enquiry: normalizeApplicationEnquiry(item.enquiry),
                  }
                : null,
          )
          .filter((x): x is { application: ApplicationRecord; enquiry: Enquiry } => Boolean(x))

        return {
          pendingTransfers,
          records,
          meta: extractPaginationMeta(appsRes.data, page, limit, records.length),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load applications'))
      }
    },
  })
}

export function useApplicationDetail(applicationId: string) {
  return useQuery({
    queryKey: applicationsKeys.detail(applicationId),
    enabled: Boolean(applicationId),
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/applications/${applicationId}`)
        const payload = unwrapEnvelope<
          | ({
              application?: RawApplicationRecord
              enquiry?: RawApplicationEnquiry
              transfer?: RawApplicationTransfer | null
              transfers?: RawApplicationTransfer[]
              activities?: RawApplicationActivity[]
            } & Partial<RawApplicationRecord>)
          | RawApplicationRecord
        >(res.data)

        const rawApp =
          payload && typeof payload === 'object' && 'application' in payload && payload.application
            ? payload.application
            : (payload as RawApplicationRecord)

        if (!rawApp || !rawApp.id) {
          throw new Error('Application record not found')
        }

        const rawEnquiry =
          ('enquiry' in payload ? payload.enquiry : undefined) ?? rawApp.enquiry
        if (!rawEnquiry) {
          throw new Error('Associated enquiry record not found')
        }

        const rawTransfers =
          ('transfers' in payload && Array.isArray(payload.transfers)
            ? payload.transfers
            : undefined) ??
          (Array.isArray(rawApp.transfers) ? rawApp.transfers : [])

        const rawTransfer =
          ('transfer' in payload ? payload.transfer : undefined) ??
          rawApp.transfer ??
          rawTransfers.find((t) => t.status === 'ACCEPTED') ??
          rawTransfers[0] ??
          null

        const rawActivities =
          ('activities' in payload && Array.isArray(payload.activities)
            ? payload.activities
            : undefined) ??
          (Array.isArray(rawApp.activities) ? rawApp.activities : [])

        return {
          application: normalizeApplicationRecord({
            ...rawApp,
            applicationPaymentStatus:
              ('applicationPaymentStatus' in payload
                ? payload.applicationPaymentStatus
                : undefined) ?? rawApp.applicationPaymentStatus,
            isApplicationFeePaid:
              ('isApplicationFeePaid' in payload
                ? payload.isApplicationFeePaid
                : undefined) ?? rawApp.isApplicationFeePaid,
            applicationPayment:
              ('applicationPayment' in payload
                ? payload.applicationPayment
                : undefined) ?? rawApp.applicationPayment,
          }),
          enquiry: normalizeApplicationEnquiry(rawEnquiry),
          transfer: normalizeTransfer(rawTransfer),
          activities: rawActivities.map((act) => ({
            ...act,
            adminName:
              act.adminName ?? act.admin?.name ?? (act.adminId ? 'FESHIA Advisor' : null),
          })),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load application record'))
      }
    },
  })
}

export function useAcceptHandover() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      transferId,
    }: {
      transferId: string
      adminId?: string
      adminName?: string
    }) => {
      try {
        const res = await apiClient.post(`/applications/handovers/${transferId}/accept`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to accept handover'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: applicationsKeys.all })
      queryClient.invalidateQueries({ queryKey: ['crm'] })
      queryClient.invalidateQueries({ queryKey: ['student'] })
    },
  })
}

export function useUpdateApplicationStatus(applicationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      processingStatus: ApplicationProcessingStatus
      internalNotes?: string
      studentVisibleNote?: string
      importantDates?: Record<string, string>
      adminId: string
      adminName: string
    }) => {
      try {
        const res = await apiClient.patch(`/applications/${applicationId}/status`, {
          processingStatus: APP_STATUS_TO_API[payload.processingStatus] ?? payload.processingStatus,
          internalNotes: payload.internalNotes || undefined,
          studentVisibleNote: payload.studentVisibleNote?.trim() || undefined,
          importantDates: payload.importantDates,
        })
        const raw = unwrapEnvelope<
          | (RawApplicationRecord & {
              application?: RawApplicationRecord
            })
          | RawApplicationRecord
        >(res.data)
        const source =
          raw && typeof raw === 'object' && 'application' in raw && raw.application
            ? raw.application
            : (raw as RawApplicationRecord)
        return normalizeApplicationRecord({
          ...source,
          applicationPaymentStatus:
            raw.applicationPaymentStatus ?? source.applicationPaymentStatus,
          isApplicationFeePaid:
            raw.isApplicationFeePaid ?? source.isApplicationFeePaid,
          applicationPayment: raw.applicationPayment ?? source.applicationPayment,
        })
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update status'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: applicationsKeys.all })
      queryClient.invalidateQueries({ queryKey: ['student'] })
    },
  })
}

export function useRequestApplicationPayment(applicationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (customMessage?: string) => {
      try {
        const res = await apiClient.post(
          `/applications/${applicationId}/request-payment`,
          {
            ...(customMessage?.trim() ? { customMessage: customMessage.trim() } : {}),
          },
        )
        const raw = unwrapEnvelope<
          | (RawApplicationRecord & {
              application?: RawApplicationRecord
            })
          | RawApplicationRecord
        >(res.data)
        const source =
          raw && typeof raw === 'object' && 'application' in raw && raw.application
            ? raw.application
            : (raw as RawApplicationRecord)
        return normalizeApplicationRecord({
          ...source,
          applicationPaymentStatus:
            raw.applicationPaymentStatus ?? source.applicationPaymentStatus,
          isApplicationFeePaid:
            raw.isApplicationFeePaid ?? source.isApplicationFeePaid,
          applicationPayment: raw.applicationPayment ?? source.applicationPayment,
        })
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to request application fee'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: applicationsKeys.all })
      queryClient.invalidateQueries({ queryKey: ['student'] })
    },
  })
}

export function useAddApplicationActivity(applicationId: string, _enquiryId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      type: ActivityType
      notes: string
      isInternal: boolean
      attachments?: ActivityAttachment[]
      adminId: string
      adminName: string
    }) => {
      try {
        const res = await apiClient.post(`/applications/${applicationId}/activities`, {
          type: payload.type,
          notes: payload.notes,
          isInternal: payload.isInternal,
          ...(payload.attachments && payload.attachments.length > 0
            ? { attachments: payload.attachments }
            : {}),
        })
        return unwrapEnvelope<LeadActivity>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to log communication'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: applicationsKeys.detail(applicationId) })
    },
  })
}
