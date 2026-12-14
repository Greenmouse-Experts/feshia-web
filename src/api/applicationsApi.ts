import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, extractPaginationMeta, extract_message, unwrapEnvelope } from './client'
import type {
  ActivityAttachment,
  ActivityType,
  ApplicationProcessingStatus,
  ApplicationRecord,
  Enquiry,
  LeadActivity,
  ProspectTransfer,
} from './types'

export const applicationsKeys = {
  all: ['applications'] as const,
  stats: ['applications', 'stats'] as const,
  list: (filters?: { status?: string; search?: string; page?: number; limit?: number }) =>
    ['applications', 'list', filters] as const,
  detail: (id: string) => ['applications', 'detail', id] as const,
}

const APP_STATUS_TO_API: Record<string, string> = {
  'Handover Accepted': 'HANDOVER_ACCEPTED',
  'Initial Consultation': 'INITIAL_CONSULTATION',
  'Documents Requested': 'DOCUMENTS_REQUESTED',
  'Documents Received': 'DOCUMENTS_RECEIVED',
  'Application Preparation': 'APPLICATION_PREPARATION',
  'Application Submitted': 'APPLICATION_SUBMITTED',
  'Awaiting University Decision': 'AWAITING_UNIVERSITY_DECISION',
  'Offer Received': 'OFFER_RECEIVED',
  'Additional Requirements Pending': 'ADDITIONAL_REQUIREMENTS_PENDING',
  'Visa Guidance': 'VISA_GUIDANCE',
  'Admission Completed': 'ADMISSION_COMPLETED',
  'Not Proceeding': 'NOT_PROCEEDING',
  Closed: 'CLOSED',
}

const APP_STATUS_FROM_API: Record<string, ApplicationProcessingStatus> = Object.fromEntries(
  Object.entries(APP_STATUS_TO_API).map(([label, code]) => [code, label as ApplicationProcessingStatus]),
) as Record<string, ApplicationProcessingStatus>

type RawApplicationActivity = LeadActivity & { admin?: { name?: string | null } | null }
type RawApplicationEnquiry = Enquiry & { university?: { name?: string | null } | null }
type RawApplicationTransfer = ProspectTransfer & {
  fromRep?: { name?: string | null } | null
  toAppAdmin?: { name?: string | null } | null
}
type RawApplicationRecord = ApplicationRecord & {
  ownerAdmin?: { name?: string | null } | null
  enquiry?: RawApplicationEnquiry
  activities?: RawApplicationActivity[]
  transfer?: RawApplicationTransfer | null
  transfers?: RawApplicationTransfer[]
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
  return {
    ...app,
    ownerAdminName: app.ownerAdminName ?? app.ownerAdmin?.name ?? 'Assigned Officer',
    processingStatus: APP_STATUS_FROM_API[app.processingStatus] ?? app.processingStatus,
    importantDates: normalizeImportantDates(app.importantDates),
    internalNotes: app.internalNotes ?? '',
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
            | { application: RawApplicationRecord; enquiry: RawApplicationEnquiry }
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
                  application: normalizeApplicationRecord(item.application),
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
          | {
              application?: RawApplicationRecord
              enquiry?: RawApplicationEnquiry
              transfer?: RawApplicationTransfer | null
              transfers?: RawApplicationTransfer[]
              activities?: RawApplicationActivity[]
            }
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
          application: normalizeApplicationRecord(rawApp),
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
        return normalizeApplicationRecord(unwrapEnvelope<ApplicationRecord>(res.data))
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
