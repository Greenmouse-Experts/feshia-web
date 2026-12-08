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
  EmailRecord,
  Enquiry,
  LeadActivity,
  LeadStatus,
  ProspectTransfer,
  RegistrationInvitation,
  User,
} from './types'

export const crmKeys = {
  all: ['crm'] as const,
  stats: ['crm', 'stats'] as const,
  leads: (filters?: { search?: string; status?: string; source?: string }) =>
    ['crm', 'leads', filters] as const,
  lead: (id: string) => ['crm', 'lead', id] as const,
  appAdmins: ['crm', 'app-admins'] as const,
}

const LEAD_STATUS_TO_API: Record<string, string> = {
  'New Lead': 'NEW',
  'Contact Attempted': 'CONTACTED',
  Contacted: 'CONTACTED',
  'Awaiting Response': 'FOLLOW_UP',
  'Follow-up Required': 'FOLLOW_UP',
  Interested: 'FOLLOW_UP',
  Qualified: 'QUALIFIED',
  'Transferred to Application Admin': 'TRANSFERRED',
  'Not Interested': 'UNQUALIFIED',
  Closed: 'CLOSED',
}

const LEAD_STATUS_FROM_API: Record<string, LeadStatus> = {
  NEW: 'New Lead',
  CONTACTED: 'Contacted',
  FOLLOW_UP: 'Follow-up Required',
  QUALIFIED: 'Qualified',
  TRANSFERRED: 'Transferred to Application Admin',
  UNQUALIFIED: 'Not Interested',
  CLOSED: 'Closed',
}

function toApiLeadStatus(status: string): string | undefined {
  if (!status || status === 'ALL') return undefined
  return LEAD_STATUS_TO_API[status] ?? status
}

function normalizeLead(lead: Enquiry): Enquiry {
  return {
    ...lead,
    leadStatus: LEAD_STATUS_FROM_API[lead.leadStatus] ?? lead.leadStatus,
  }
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
            byStatus['Transferred to Application Admin'] ??
            0,
          registered: raw.registered ?? raw.registeredStudents ?? 0,
        }
      } catch {
        const total = db.enquiries.length
        const newLeads = db.enquiries.filter((e) => e.leadStatus === 'New Lead').length
        const contacted = db.enquiries.filter((e) =>
          ['Contacted', 'Contact Attempted', 'Awaiting Response'].includes(e.leadStatus),
        ).length
        const qualified = db.enquiries.filter((e) => e.leadStatus === 'Qualified').length
        const transferred = db.enquiries.filter(
          (e) => e.leadStatus === 'Transferred to Application Admin',
        ).length
        const registered = db.enquiries.filter(
          (e) => e.registrationStatus === 'Registered',
        ).length
        return { total, newLeads, contacted, qualified, transferred, registered }
      }
    },
  })
}

export function useCrmLeads(filters?: { search?: string; status?: string; source?: string }) {
  return useQuery({
    queryKey: crmKeys.leads(filters),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/crm/leads', {
          params: {
            search: filters?.search?.trim() || undefined,
            status: toApiLeadStatus(filters?.status ?? 'ALL'),
            page: 1,
            limit: 50,
          },
        })
        const list = unwrapEnvelope<Enquiry[]>(res.data)
        const normalized = (Array.isArray(list) ? list : []).map(normalizeLead)
        if (filters?.source && filters.source !== 'ALL') {
          return normalized.filter(
            (e) =>
              e.source === filters.source ||
              (filters.source === 'UNIVERSITY_KNOW_MORE' &&
                (e.source as string) === 'UNIVERSITY_PAGE') ||
              (filters.source === 'TALK_TO_CONSULTANT' && (e.source as string) === 'WEBSITE'),
          )
        }
        return normalized
      } catch {
        let items = [...db.enquiries]
        if (filters?.status && filters.status !== 'ALL') {
          items = items.filter((e) => e.leadStatus === filters.status)
        }
        if (filters?.source && filters.source !== 'ALL') {
          items = items.filter((e) => e.source === filters.source)
        }
        if (filters?.search?.trim()) {
          const q = filters.search.toLowerCase()
          items = items.filter(
            (e) =>
              e.fullName.toLowerCase().includes(q) ||
              e.email.toLowerCase().includes(q) ||
              e.phone.includes(q) ||
              e.referenceNumber.toLowerCase().includes(q),
          )
        }
        return items
      }
    },
  })
}

export function useCrmLeadDetail(id: string) {
  return useQuery({
    queryKey: crmKeys.lead(id),
    enabled: Boolean(id),
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/crm/leads/${id}`)
        const payload = unwrapEnvelope<{
          lead: Enquiry
          activities: LeadActivity[]
          emails: EmailRecord[]
          invitation: RegistrationInvitation | null
          transfer: ProspectTransfer | null
        }>(res.data)
        return {
          ...payload,
          lead: normalizeLead(payload.lead),
        }
      } catch {
        const lead = db.enquiries.find((e) => e.id === id)
        if (!lead) throw new Error('Lead not found')
        const activities = db.activities
          .filter((a) => a.enquiryId === id)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        const emails = db.emails.filter((m) => m.enquiryId === id)
        const invitation = db.invitations.find((inv) => inv.enquiryId === id) ?? null
        const transfer = db.transfers.find((t) => t.enquiryId === id) ?? null
        return { lead, activities, emails, invitation, transfer }
      }
    },
  })
}

export function useApplicationAdmins() {
  return useQuery({
    queryKey: crmKeys.appAdmins,
    queryFn: async (): Promise<User[]> => {
      try {
        const res = await apiClient.get('/admin/users', {
          params: { role: 'APPLICATION_ADMIN' },
        })
        const list = unwrapEnvelope<User[]>(res.data)
        return Array.isArray(list)
          ? list.filter((u) => u.role === 'APPLICATION_ADMIN' && (u.status ?? 'ACTIVE') === 'ACTIVE')
          : []
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          // CUSTOMER_REP receives 403 from /admin/users on live backend; avoid returning fake mock UUIDs
          return []
        }
        return db.users.filter((u) => u.role === 'APPLICATION_ADMIN' && u.status === 'ACTIVE')
      }
    },
  })
}

export function useUpdateLeadStatus(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      leadStatus,
      adminId,
      adminName,
    }: {
      leadStatus: LeadStatus
      adminId: string
      adminName: string
    }) => {
      try {
        const res = await apiClient.patch(`/crm/leads/${leadId}`, {
          leadStatus: toApiLeadStatus(leadStatus) ?? leadStatus,
        })
        return normalizeLead(unwrapEnvelope<Enquiry>(res.data))
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to update lead status'))
        }
        const lead = db.enquiries.find((e) => e.id === leadId)
        if (!lead) throw new Error('Lead not found')
        if (lead.leadStatus === 'Transferred to Application Admin') {
          throw new Error('Transferred records are owned by Application Admin.')
        }
        lead.leadStatus = leadStatus
        lead.studentFacingStatus =
          leadStatus === 'Qualified'
            ? 'Qualified for Application Support'
            : leadStatus === 'Contacted'
              ? 'Advisor Contacted'
              : leadStatus

        db.activities.unshift({
          id: `act-${Date.now()}`,
          enquiryId: leadId,
          adminId,
          adminName,
          studentId: null,
          type: 'STATUS_CHANGE',
          notes: `Status updated to ${leadStatus}`,
          isInternal: true,
          followUpAt: null,
          createdAt: new Date().toISOString(),
        })
        return lead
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
      adminId: string
      adminName: string
    }) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/activities`, {
          type: payload.type,
          notes: payload.notes,
          isInternal: payload.isInternal,
          followUpAt: payload.followUpAt ?? undefined,
        })
        return unwrapEnvelope<LeadActivity>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to log activity'))
        }
        const activity = {
          id: `act-${Date.now()}`,
          enquiryId: leadId,
          adminId: payload.adminId,
          adminName: payload.adminName,
          studentId: null,
          type: payload.type,
          notes: payload.notes,
          isInternal: payload.isInternal,
          followUpAt: payload.followUpAt ?? null,
          createdAt: new Date().toISOString(),
        }
        db.activities.unshift(activity)
        return activity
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
      senderId: string
      senderName: string
    }) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/send-email`, {
          subject: payload.subject,
          body: payload.body,
          includeRegistrationLink: true,
        })
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to send email'))
        }
        const lead = db.enquiries.find((e) => e.id === leadId)
        if (!lead) throw new Error('Lead not found')

        let inv = db.invitations.find((i) => i.enquiryId === leadId && i.status === 'SENT')
        if (!inv) {
          const token = `fsh-inv-${lead.referenceNumber.toLowerCase()}-${Math.random().toString(36).slice(2, 7)}`
          inv = {
            id: `inv-${Date.now()}`,
            enquiryId: leadId,
            token,
            expiresAt: new Date(
              Date.now() + db.settings.invitationExpiryHours * 3600 * 1000,
            ).toISOString(),
            usedAt: null,
            status: 'SENT',
            createdAt: new Date().toISOString(),
          }
          db.invitations.unshift(inv)
        }
        if (lead.registrationStatus !== 'Registered') {
          lead.registrationStatus = 'Invitation Sent'
        }

        const emailRecord = {
          id: `eml-${Date.now()}`,
          enquiryId: leadId,
          senderId: payload.senderId,
          senderName: payload.senderName,
          recipientEmail: lead.email,
          subject: payload.subject,
          body: payload.body,
          deliveryStatus: 'DELIVERED' as const,
          sentAt: new Date().toISOString(),
        }
        db.emails.unshift(emailRecord)
        db.activities.unshift({
          id: `act-${Date.now()}`,
          enquiryId: leadId,
          adminId: payload.senderId,
          adminName: payload.senderName,
          studentId: null,
          type: 'EMAIL',
          notes: `Sent branded email "${payload.subject}" with registration link.`,
          isInternal: false,
          followUpAt: null,
          createdAt: new Date().toISOString(),
        })

        return { emailRecord, invitation: inv }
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
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to regenerate invitation'))
        }
        const lead = db.enquiries.find((e) => e.id === leadId)
        if (!lead) throw new Error('Lead not found')
        db.invitations.forEach((i) => {
          if (i.enquiryId === leadId && i.status === 'SENT') i.status = 'EXPIRED'
        })
        const token = `fsh-inv-${lead.referenceNumber.toLowerCase()}-${Math.random().toString(36).slice(2, 7)}`
        const inv = {
          id: `inv-${Date.now()}`,
          enquiryId: leadId,
          token,
          expiresAt: new Date(
            Date.now() + db.settings.invitationExpiryHours * 3600 * 1000,
          ).toISOString(),
          usedAt: null,
          status: 'SENT' as const,
          createdAt: new Date().toISOString(),
        }
        db.invitations.unshift(inv)
        lead.registrationStatus = 'Invitation Sent'
        return inv
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.lead(leadId) })
    },
  })
}

export function useTransferLead(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      toAppAdminId: string
      handoverNotes: string
      fromRepId: string
      fromRepName: string
    }) => {
      try {
        const res = await apiClient.post(`/crm/leads/${leadId}/transfer`, {
          toAppAdminId: payload.toAppAdminId,
          handoverNotes: payload.handoverNotes,
        })
        return unwrapEnvelope<ProspectTransfer>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to transfer lead'))
        }
        const lead = db.enquiries.find((e) => e.id === leadId)
        if (!lead) throw new Error('Lead not found')
        if (lead.leadStatus !== 'Qualified') {
          throw new Error('Only Qualified prospects can be transferred to Application Admin.')
        }
        const targetAdmin = db.users.find((u) => u.id === payload.toAppAdminId)
        if (!targetAdmin) throw new Error('Target Application Admin not found')

        lead.leadStatus = 'Transferred to Application Admin'
        lead.studentFacingStatus = 'Transferred to Application Team'

        const transfer = {
          id: `trf-${Date.now()}`,
          enquiryId: leadId,
          fromRepId: payload.fromRepId,
          fromRepName: payload.fromRepName,
          toAppAdminId: targetAdmin.id,
          toAppAdminName: targetAdmin.name,
          handoverNotes: payload.handoverNotes,
          status: 'PENDING' as const,
          acceptedAt: null,
          createdAt: new Date().toISOString(),
        }
        db.transfers.unshift(transfer)

        return transfer
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.all })
      queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}
