import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, extractPaginationMeta, extract_message, unwrapEnvelope } from './client'
import type {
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

function normalizeApplicationRecord(app: ApplicationRecord): ApplicationRecord {
  return {
    ...app,
    processingStatus: APP_STATUS_FROM_API[app.processingStatus] ?? app.processingStatus,
    importantDates: Array.isArray(app.importantDates) ? app.importantDates : [],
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
            | { transfer: ProspectTransfer; enquiry: Enquiry }
            | (ProspectTransfer & { enquiry?: Enquiry })
          >
        >(handoverRes.data)
        const rawRecords = unwrapEnvelope<
          Array<
            | { application: ApplicationRecord; enquiry: Enquiry }
            | (ApplicationRecord & { enquiry?: Enquiry })
          >
        >(appsRes.data)

        const pendingTransfers = (Array.isArray(rawPending) ? rawPending : [])
          .map((item) =>
            'transfer' in item
              ? item
              : item.enquiry
                ? { transfer: item, enquiry: item.enquiry }
                : null,
          )
          .filter((x): x is { transfer: ProspectTransfer; enquiry: Enquiry } => Boolean(x))

        const records = (Array.isArray(rawRecords) ? rawRecords : [])
          .map((item) =>
            'application' in item
              ? { application: normalizeApplicationRecord(item.application), enquiry: item.enquiry }
              : item.enquiry
                ? { application: normalizeApplicationRecord(item), enquiry: item.enquiry }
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
        const payload = unwrapEnvelope<{
          application: ApplicationRecord
          enquiry: Enquiry
          transfer: ProspectTransfer | null
          activities: LeadActivity[]
        }>(res.data)
        return {
          ...payload,
          application: normalizeApplicationRecord(payload.application),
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
      adminId: string
      adminName: string
    }) => {
      try {
        const res = await apiClient.post(`/applications/${applicationId}/activities`, {
          type: payload.type,
          notes: payload.notes,
          isInternal: payload.isInternal,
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
