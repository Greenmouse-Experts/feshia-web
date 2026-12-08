import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  extractApiError,
  isNetworkOrServerUnavailable,
  unwrapEnvelope,
} from './client'
import { db } from './mockDb'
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
  list: (filters?: { status?: string; search?: string }) =>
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
      } catch {
        const pendingHandovers = db.transfers.filter((t) => t.status === 'PENDING').length
        const acceptedHandovers = db.transfers.filter((t) => t.status === 'ACCEPTED').length
        const activeProcessing = db.applications.filter(
          (a) => !['Admission Completed', 'Not Proceeding', 'Closed'].includes(a.processingStatus),
        ).length
        const completed = db.applications.filter(
          (a) => a.processingStatus === 'Admission Completed',
        ).length
        return { pendingHandovers, acceptedHandovers, activeProcessing, completed }
      }
    },
  })
}

export function useApplicationsList(filters?: { status?: string; search?: string }) {
  return useQuery({
    queryKey: applicationsKeys.list(filters),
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
              page: 1,
              limit: 20,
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

        return { pendingTransfers, records }
      } catch {
        const pendingTransfers = db.transfers
          .filter((t) => t.status === 'PENDING')
          .map((t) => ({
            transfer: t,
            enquiry: db.enquiries.find((e) => e.id === t.enquiryId)!,
          }))
          .filter((item) => Boolean(item.enquiry))

        let records = db.applications
          .map((app) => ({
            application: app,
            enquiry: db.enquiries.find((e) => e.id === app.enquiryId)!,
          }))
          .filter((item) => Boolean(item.enquiry))

        if (filters?.status && filters.status !== 'ALL') {
          records = records.filter((r) => r.application.processingStatus === filters.status)
        }
        if (filters?.search?.trim()) {
          const q = filters.search.toLowerCase()
          records = records.filter(
            (r) =>
              r.enquiry.fullName.toLowerCase().includes(q) ||
              r.enquiry.referenceNumber.toLowerCase().includes(q) ||
              (r.enquiry.universityName ?? '').toLowerCase().includes(q),
          )
        }

        return { pendingTransfers, records }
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
      } catch {
        const application = db.applications.find((a) => a.id === applicationId)
        if (!application) throw new Error('Application record not found')
        const enquiry = db.enquiries.find((e) => e.id === application.enquiryId)
        if (!enquiry) throw new Error('Enquiry not found')
        const transfer = db.transfers.find((t) => t.enquiryId === enquiry.id) ?? null
        const activities = db.activities
          .filter((a) => a.enquiryId === enquiry.id)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        return { application, enquiry, transfer, activities }
      }
    },
  })
}

export function useAcceptHandover() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      transferId,
      adminId,
      adminName,
    }: {
      transferId: string
      adminId: string
      adminName: string
    }) => {
      try {
        const res = await apiClient.post(`/applications/handovers/${transferId}/accept`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to accept handover'))
        }
        const transfer = db.transfers.find((t) => t.id === transferId)
        if (!transfer) throw new Error('Handover not found')
        transfer.status = 'ACCEPTED'
        transfer.acceptedAt = new Date().toISOString()

        const appRecord = {
          id: `app-${Date.now()}`,
          enquiryId: transfer.enquiryId,
          ownerAdminId: adminId,
          ownerAdminName: adminName,
          processingStatus: 'Handover Accepted' as const,
          importantDates: [],
          internalNotes: transfer.handoverNotes,
          updatedAt: new Date().toISOString(),
        }
        db.applications.unshift(appRecord)

        const enquiry = db.enquiries.find((e) => e.id === transfer.enquiryId)
        if (enquiry) {
          enquiry.studentFacingStatus = 'In Application Review'
        }

        return appRecord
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
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to update status'))
        }
        const app = db.applications.find((a) => a.id === applicationId)
        if (!app) throw new Error('Application record not found')
        app.processingStatus = payload.processingStatus
        if (payload.internalNotes !== undefined) app.internalNotes = payload.internalNotes
        app.updatedAt = new Date().toISOString()

        const enquiry = db.enquiries.find((e) => e.id === app.enquiryId)
        if (enquiry) {
          enquiry.studentFacingStatus = payload.processingStatus
        }

        db.activities.unshift({
          id: `act-${Date.now()}`,
          enquiryId: app.enquiryId,
          adminId: payload.adminId,
          adminName: payload.adminName,
          studentId: null,
          type: 'STATUS_CHANGE',
          notes: `Application processing stage updated to "${payload.processingStatus}".`,
          isInternal: true,
          followUpAt: null,
          createdAt: new Date().toISOString(),
        })
        return app
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: applicationsKeys.all })
    },
  })
}

export function useAddApplicationActivity(applicationId: string, enquiryId: string) {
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
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to log communication'))
        }
        const activity = {
          id: `act-${Date.now()}`,
          enquiryId,
          adminId: payload.adminId,
          adminName: payload.adminName,
          studentId: null,
          type: payload.type,
          notes: payload.notes,
          isInternal: payload.isInternal,
          followUpAt: null,
          createdAt: new Date().toISOString(),
        }
        db.activities.unshift(activity)
        return activity
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: applicationsKeys.detail(applicationId) })
    },
  })
}
