import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, extractPaginationMeta, extract_message, unwrapEnvelope } from './client'
import type {
  ActivityAttachment,
  ActivityType,
  Appointment,
  AppointmentAvailability,
  AppointmentStatus,
  DateAvailabilityOverride,
  EmailRecord,
  Enquiry,
  LeadActivity,
  LeadStatus,
  PaginatedResult,
  ProspectTransfer,
  RegistrationInvitation,
  User,
  WeeklyAvailabilityDay,
} from './types'

export const crmKeys = {
  all: ['crm'] as const,
  stats: ['crm', 'stats'] as const,
  leads: (filters?: {
    search?: string
    status?: string
    source?: string
    page?: number
    limit?: number
  }) => ['crm', 'leads', filters] as const,
  lead: (id: string) => ['crm', 'lead', id] as const,
  appAdmins: ['crm', 'app-admins'] as const,
  appointments: (filters?: {
    page?: number
    limit?: number
    search?: string
    status?: string
  }) => ['crm', 'appointments', filters] as const,
  availability: ['crm', 'appointments', 'availability'] as const,
}

const LEAD_STATUS_TO_API: Record<string, string> = {
  'New Lead': 'NEW',
  'Contact Attempted': 'CONTACTED',
  Contacted: 'CONTACTED',
  'Awaiting Response': 'FOLLOW_UP',
  'Follow-up Required': 'FOLLOW_UP',
  Interested: 'FOLLOW_UP',
  Qualified: 'QUALIFIED',
  Transferred: 'TRANSFERRED',
  'Transferred to Application Admin': 'TRANSFERRED',
  'Not Interested': 'UNQUALIFIED',
  Closed: 'CLOSED',
}

const LEAD_STATUS_FROM_API: Record<string, LeadStatus> = {
  NEW: 'New Lead',
  CONTACTED: 'Contacted',
  FOLLOW_UP: 'Follow-up Required',
  QUALIFIED: 'Qualified',
  TRANSFERRED: 'Transferred',
  UNQUALIFIED: 'Not Interested',
  CLOSED: 'Closed',
}

const LEAD_SOURCE_TO_API: Record<string, string> = {
  UNIVERSITY_KNOW_MORE: 'UNIVERSITY_PAGE',
  TALK_TO_CONSULTANT: 'WEBSITE',
  CONTACT_US: 'WEBSITE',
}

function toApiLeadSource(source?: string): string | undefined {
  if (!source || source === 'ALL') return undefined
  return LEAD_SOURCE_TO_API[source] ?? source
}

function toApiLeadStatus(status: string): string | undefined {
  if (!status || status === 'ALL') return undefined
  return LEAD_STATUS_TO_API[status] ?? status
}

function normalizeLead(
  lead: Enquiry & {
    university?: { name?: string | null } | null
  },
): Enquiry {
  const assignedRepId = lead.assignedRepId ?? lead.assignedRep?.id ?? null
  return {
    ...lead,
    universityName: lead.universityName ?? lead.university?.name ?? null,
    assignedRepId,
    assignedRepName: lead.assignedRepName ?? lead.assignedRep?.name ?? null,
    assignedRep: lead.assignedRep ?? null,
    isClaimed: Boolean(lead.isClaimed ?? assignedRepId),
    leadStatus: LEAD_STATUS_FROM_API[lead.leadStatus] ?? lead.leadStatus,
  }
}

function pickLatestByCreatedAt<T extends { createdAt?: string }>(items?: T[]): T | null {
  if (!Array.isArray(items) || items.length === 0) return null
  if (items.length === 1) return items[0]
  return [...items].sort(
    (a, b) =>
      new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
  )[0]
}

export function useCrmStats() {
  return useQuery({
    queryKey: crmKeys.stats,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/crm/stats')
        const raw = unwrapEnvelope<{
          total?: number
          totalLeads?: number
          newLeads?: number
          contacted?: number
          qualified?: number
          transferred?: number
          registered?: number
          registeredStudents?: number
          byStatus?: Record<string, number>
        }>(res.data)
        const byStatus = raw.byStatus ?? {}
        return {
          total: raw.total ?? raw.totalLeads ?? 0,
          newLeads: raw.newLeads ?? byStatus.NEW ?? byStatus['New Lead'] ?? 0,
          contacted:
            raw.contacted ??
            (byStatus.CONTACTED ?? 0) +
              (byStatus.CONTACT_ATTEMPTED ?? 0) +
              (byStatus.FOLLOW_UP ?? 0) +
              (byStatus.AWAITING_RESPONSE ?? 0),
          qualified: raw.qualified ?? byStatus.QUALIFIED ?? 0,
          transferred:
            raw.transferred ??
            byStatus.TRANSFERRED ??
            byStatus.Transferred ??
            byStatus['Transferred to Application Admin'] ??
            0,
          registered: raw.registered ?? raw.registeredStudents ?? 0,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load CRM stats'))
      }
    },
  })
}

export function useCrmLeads(filters?: {
  search?: string
  status?: string
  source?: string
  page?: number
  limit?: number
}) {
  const page = filters?.page && filters.page >= 1 ? filters.page : 1
  const limit = filters?.limit && filters.limit >= 1 ? filters.limit : 20
  return useQuery({
    queryKey: crmKeys.leads({ ...filters, page, limit }),
    queryFn: async (): Promise<PaginatedResult<Enquiry>> => {
      try {
        const res = await apiClient.get('/crm/leads', {
          params: {
            search: filters?.search?.trim() || undefined,
            status: toApiLeadStatus(filters?.status ?? 'ALL'),
            source: toApiLeadSource(filters?.source),
            page,
            limit,
          },
        })
        const list = unwrapEnvelope<Enquiry[]>(res.data)
        const items = (Array.isArray(list) ? list : []).map(normalizeLead)
        return {
          items,
          meta: extractPaginationMeta(res.data, page, limit, items.length),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load leads'))
      }
    },
  })
}

type RawLeadActivity = LeadActivity & { admin?: { name?: string | null } | null }
type RawEmailRecord = EmailRecord & { sender?: { name?: string | null } | null }
type RawProspectTransfer = ProspectTransfer & {
  fromRep?: { name?: string | null } | null
  toAppAdmin?: { name?: string | null } | null
}
type RawLead = Enquiry & { university?: { name?: string | null } | null }

interface LeadDetailEnvelope {
  lead?: RawLead
  activities?: RawLeadActivity[]
  emails?: RawEmailRecord[]
  invitation?: RegistrationInvitation | null
  invitations?: RegistrationInvitation[]
  transfer?: RawProspectTransfer | null
  transfers?: RawProspectTransfer[]
}

export function useCrmLeadDetail(id: string) {
  return useQuery({
    queryKey: crmKeys.lead(id),
    enabled: Boolean(id),
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/crm/leads/${id}`)
        const payload = unwrapEnvelope<LeadDetailEnvelope | (RawLead & LeadDetailEnvelope)>(
          res.data,
        )
        const rawLead =
          payload && typeof payload === 'object' && 'lead' in payload && payload.lead
            ? payload.lead
            : (payload as RawLead)

        if (!rawLead || !rawLead.id) {
          throw new Error('Prospect record not found')
        }

        const activities: LeadActivity[] = Array.isArray(payload.activities)
          ? payload.activities.map((act) => ({
              ...act,
              adminName: act.adminName ?? act.admin?.name ?? null,
            }))
          : []

        const emails: EmailRecord[] = Array.isArray(payload.emails)
          ? payload.emails.map((em) => ({
              ...em,
              senderName: em.senderName ?? em.sender?.name ?? 'Advisor',
            }))
          : []

        const invitation =
          payload.invitation ?? pickLatestByCreatedAt(payload.invitations)

        const rawTransfer =
          payload.transfer ?? pickLatestByCreatedAt(payload.transfers)
        const transfer: ProspectTransfer | null = rawTransfer
          ? {
              ...rawTransfer,
              fromRepName:
                rawTransfer.fromRepName ?? rawTransfer.fromRep?.name ?? 'Customer Rep',
              toAppAdminName:
                rawTransfer.toAppAdminName ??
                rawTransfer.toAppAdmin?.name ??
                'Application Admin',
            }
          : null

        const transfers: ProspectTransfer[] = Array.isArray(payload.transfers)
          ? payload.transfers.map((t) => ({
              ...t,
              fromRepName:
                t.fromRepName ?? t.fromRep?.name ?? 'Customer Rep',
              toAppAdminName:
                t.toAppAdminName ??
                t.toAppAdmin?.name ??
                'Application Admin',
            }))
          : []

        return {
          lead: normalizeLead(rawLead),
          activities,
          emails,
          invitation,
          transfer,
          transfers,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load lead details'))
      }
    },
  })
}

export function useApplicationAdmins() {
  return useQuery({
    queryKey: crmKeys.appAdmins,
    queryFn: async (): Promise<User[]> => {
      try {
        const res = await apiClient.get('/crm/application-admins')
        const list = unwrapEnvelope<Array<Partial<User> & { id: string; name: string; email: string }>>(
          res.data,
        )
        return Array.isArray(list)
          ? list.map((u) => ({
              id: u.id,
              name: u.name,
              email: u.email,
              phone: u.phone,
              role: (u.role ?? 'APPLICATION_ADMIN') as User['role'],
              status: u.status ?? 'ACTIVE',
            }))
          : []
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load application admins'))
      }
    },
  })
}

export interface CrmAppointmentsPageResult {
  items: Appointment[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

function normalizeAppointment(raw: Partial<Appointment>): Appointment {
  return {
    id: raw.id ?? '',
    studentId: raw.studentId ?? raw.student?.id ?? '',
    studentName: raw.studentName ?? raw.student?.name ?? raw.student?.email ?? 'Student',
    studentEmail: raw.studentEmail ?? raw.student?.email ?? null,
    studentPhone: raw.studentPhone ?? raw.student?.phone ?? null,
    student: raw.student ?? null,
    adminId: raw.adminId ?? raw.admin?.id ?? raw.assignedRep?.id ?? null,
    adminName: raw.adminName ?? raw.admin?.name ?? raw.assignedRep?.name ?? null,
    admin: raw.admin ?? null,
    assignedRep: raw.assignedRep ?? null,
    scheduledAt: raw.scheduledAt ?? new Date().toISOString(),
    type: raw.type ?? 'Initial Consultation',
    locationType: raw.locationType ?? null,
    locationDetails: raw.locationDetails ?? null,
    notes: raw.notes ?? '',
    rescheduleResponseNote: raw.rescheduleResponseNote ?? null,
    status: (raw.status ?? 'PENDING') as AppointmentStatus,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

export function useCrmAppointments(filters?: {
  page?: number
  limit?: number
  search?: string
  status?: string
}) {
  const page = filters?.page ?? 1
  const limit = filters?.limit ?? 20
  return useQuery({
    queryKey: crmKeys.appointments(filters),
    queryFn: async (): Promise<CrmAppointmentsPageResult> => {
      try {
        const res = await apiClient.get('/crm/appointments', {
          params: {
            page,
            limit,
            search: filters?.search?.trim() || undefined,
            status: filters?.status && filters.status !== 'ALL' ? filters.status : undefined,
          },
        })
        const rawList = unwrapEnvelope<Array<Partial<Appointment>>>(res.data)
        const items = (Array.isArray(rawList) ? rawList : []).map(normalizeAppointment)
        const meta = (res.data as { meta?: CrmAppointmentsPageResult['meta'] })?.meta ?? {
          total: items.length,
          page,
          limit,
          totalPages: 1,
        }
        return { items, meta }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load appointments'))
      }
    },
  })
}

export function useUpdateCrmAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      appointmentId,
      status,
      scheduledAt,
      adminId,
      locationDetails,
      notes,
    }: {
      appointmentId: string
      status?: AppointmentStatus
      scheduledAt?: string
      adminId?: string
      locationDetails?: string
      notes?: string
    }) => {
      try {
        const body: Record<string, string> = {}
        if (status) body.status = status
        if (scheduledAt) body.scheduledAt = scheduledAt
        if (adminId) body.adminId = adminId
        if (locationDetails !== undefined) {
          body.locationDetails = locationDetails.trim()
        }
        if (notes !== undefined) body.notes = notes
        const res = await apiClient.patch(`/crm/appointments/${appointmentId}`, body)
        return normalizeAppointment(unwrapEnvelope<Partial<Appointment>>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update appointment'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm', 'appointments'] })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointments'] })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
    },
  })
}

export function useCrmAvailability() {
  return useQuery({
    queryKey: crmKeys.availability,
    queryFn: async (): Promise<AppointmentAvailability> => {
      try {
        const res = await apiClient.get('/crm/appointments/availability')
        const raw = unwrapEnvelope<Partial<AppointmentAvailability>>(res.data)
        return {
          weeklySchedule: Array.isArray(raw?.weeklySchedule) ? raw.weeklySchedule : [],
          dateOverrides: Array.isArray(raw?.dateOverrides) ? raw.dateOverrides : [],
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load appointment availability'))
      }
    },
  })
}

export function useUpdateWeeklyAvailability() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (days: Pick<WeeklyAvailabilityDay, 'dayOfWeek' | 'isActive' | 'timeSlots'>[]) => {
      try {
        const res = await apiClient.put('/crm/appointments/availability/weekly', { days })
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update weekly availability'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.availability })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
    },
  })
}

export function useUpsertDateOverrides() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (
      dates: Array<Pick<DateAvailabilityOverride, 'date' | 'isClosed' | 'timeSlots'> & { note?: string }>,
    ) => {
      try {
        const res = await apiClient.put('/crm/appointments/availability/dates', { dates })
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to save date overrides'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.availability })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
    },
  })
}

export function useDeleteDateOverride() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (date: string) => {
      try {
        const res = await apiClient.delete(
          `/crm/appointments/availability/dates/${encodeURIComponent(date)}`,
        )
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to delete date override'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.availability })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
    },
  })
}

export function useClaimLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (leadId: string) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/claim`)
        return normalizeLead(unwrapEnvelope<Enquiry>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to accept lead ownership'))
      }
    },
    onSuccess: (_lead, leadId) => {
      queryClient.invalidateQueries({ queryKey: crmKeys.all })
      queryClient.invalidateQueries({ queryKey: crmKeys.lead(leadId) })
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.all })
    },
  })
}

export function useUpdateLeadStatus(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      leadStatus,
    }: {
      leadStatus: LeadStatus
      adminId?: string
      adminName?: string
    }) => {
      try {
        const res = await apiClient.patch(`/crm/leads/${leadId}`, {
          leadStatus: toApiLeadStatus(leadStatus) ?? leadStatus,
        })
        return normalizeLead(unwrapEnvelope<Enquiry>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update lead status'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.all })
    },
  })
}

export function useAddLeadActivity(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      type: ActivityType
      notes: string
      isInternal: boolean
      followUpAt?: string | null
      attachments?: ActivityAttachment[]
      adminId?: string
      adminName?: string
    }) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/activities`, {
          type: payload.type,
          notes: payload.notes,
          isInternal: payload.isInternal,
          followUpAt: payload.followUpAt ?? undefined,
          ...(payload.attachments && payload.attachments.length > 0
            ? { attachments: payload.attachments }
            : {}),
        })
        return unwrapEnvelope<LeadActivity>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to log activity'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.lead(leadId) })
    },
  })
}

export function useSendProspectEmail(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      subject: string
      body: string
      senderId?: string
      senderName?: string
    }) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/send-email`, {
          subject: payload.subject,
          body: payload.body,
          includeRegistrationLink: true,
        })
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to send email'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.all })
    },
  })
}

export function useRegenerateInvitation(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/invitations/regenerate`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to regenerate invitation'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.lead(leadId) })
    },
  })
}

export function useRequestLeadPayment(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (customMessage?: string) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/request-payment`, {
          customMessage:
            customMessage?.trim() ||
            'Please complete your application processing fee so we can transfer your file to an Application Admin.',
        })
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to request payment'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.lead(leadId) })
      queryClient.invalidateQueries({ queryKey: crmKeys.all })
      queryClient.invalidateQueries({ queryKey: ['student'] })
    },
  })
}

export function useTransferLead(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      toAppAdminId: string
      handoverNotes: string
      fromRepId?: string
      fromRepName?: string
    }) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/transfer`, {
          toAppAdminId: payload.toAppAdminId,
          handoverNotes: payload.handoverNotes,
        })
        return unwrapEnvelope<ProspectTransfer>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to transfer lead'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.all })
      queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}
