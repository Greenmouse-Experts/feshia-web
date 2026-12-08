import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  extractApiError,
  isNetworkOrServerUnavailable,
  unwrapEnvelope,
} from './client'
import { db } from './mockDb'
import type { AuditLog, SystemSettings, User, UserRole } from './types'

export const adminKeys = {
  all: ['admin'] as const,
  users: ['admin', 'users'] as const,
  auditLogs: (roleFilter?: string) => ['admin', 'audit-logs', roleFilter] as const,
  reports: ['admin', 'reports'] as const,
  settings: ['admin', 'settings'] as const,
}

export function useAdminUsers() {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/admin/users')
        return unwrapEnvelope<User[]>(res.data)
      } catch {
        return [...db.users]
      }
    },
  })
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      name: string
      email: string
      phone: string
      role: UserRole
      password?: string
      actorId: string
      actorName: string
    }) => {
      try {
        const res = await apiClient.post('/admin/users', {
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          password: payload.password ?? 'Password@123',
          role: payload.role,
        })
        return unwrapEnvelope<User>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to create user'))
        }
        if (db.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) {
          throw new Error('A user with this email already exists.')
        }
        const user: User = {
          id: `usr-${Date.now()}`,
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          role: payload.role,
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
        }
        db.users.unshift(user)
        db.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId: payload.actorId,
          actorName: payload.actorName,
          actorRole: 'SUPER_ADMIN',
          action: 'USER_CREATED',
          entityType: 'User',
          entityId: user.email,
          metadata: { role: user.role },
          createdAt: new Date().toISOString(),
        })
        return user
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useToggleUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      userId,
      actorId,
      actorName,
    }: {
      userId: string
      actorId: string
      actorName: string
    }) => {
      try {
        const res = await apiClient.patch(`/admin/users/${userId}/status`)
        return unwrapEnvelope<User>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to toggle user status'))
        }
        const user = db.users.find((u) => u.id === userId)
        if (!user) throw new Error('User not found')
        user.status = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
        db.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId,
          actorName,
          actorRole: 'SUPER_ADMIN',
          action: 'USER_STATUS_UPDATED',
          entityType: 'User',
          entityId: user.email,
          metadata: { status: user.status },
          createdAt: new Date().toISOString(),
        })
        return user
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useAuditLogs(roleFilter?: string) {
  return useQuery({
    queryKey: adminKeys.auditLogs(roleFilter),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/admin/audit-logs', {
          params: {
            role: roleFilter && roleFilter !== 'ALL' ? roleFilter : undefined,
            page: 1,
            limit: 25,
          },
        })
        return unwrapEnvelope<AuditLog[]>(res.data)
      } catch {
        if (roleFilter && roleFilter !== 'ALL') {
          return db.auditLogs.filter((l) => l.actorRole === roleFilter)
        }
        return [...db.auditLogs]
      }
    },
  })
}

export function useAdminReports() {
  return useQuery({
    queryKey: adminKeys.reports,
    queryFn: async () => {
      try {
        const [leadsRes, convRes] = await Promise.all([
          apiClient.get('/admin/reports/leads'),
          apiClient.get('/admin/reports/conversions'),
        ])
        const leadsData = unwrapEnvelope<Record<string, unknown>>(leadsRes.data)
        const convData = unwrapEnvelope<Record<string, unknown>>(convRes.data)
        return {
          totalEnquiries: Number(leadsData?.totalEnquiries ?? db.enquiries.length),
          qualifiedLeads: Number(leadsData?.qualifiedLeads ?? 0),
          registeredStudents: Number(convData?.registeredStudents ?? 0),
          totalUniversities: Number(convData?.totalUniversities ?? db.universities.length),
          conversionRate: Number(convData?.conversionRate ?? 0),
          byDestination: Array.isArray(leadsData?.byDestination)
            ? (leadsData.byDestination as { country: string; enquiries: number }[])
            : db.destinations.map((d) => ({
                country: d.country.split(' (')[0],
                enquiries: db.enquiries.filter((e) =>
                  d.country.toLowerCase().includes(e.destinationCountry.toLowerCase()),
                ).length,
              })),
        }
      } catch {
        const totalEnquiries = db.enquiries.length
        const qualifiedLeads = db.enquiries.filter((e) =>
          ['Qualified', 'Transferred to Application Admin'].includes(e.leadStatus),
        ).length
        const registeredStudents = db.users.filter((u) => u.role === 'REGISTERED_STUDENT').length
        const totalUniversities = db.universities.length
        const byDestination = db.destinations.map((d) => ({
          country: d.country.split(' (')[0],
          enquiries: db.enquiries.filter((e) =>
            d.country.toLowerCase().includes(e.destinationCountry.toLowerCase()),
          ).length,
        }))
        return {
          totalEnquiries,
          qualifiedLeads,
          registeredStudents,
          totalUniversities,
          conversionRate: totalEnquiries
            ? Math.round((qualifiedLeads / totalEnquiries) * 100)
            : 0,
          byDestination,
        }
      }
    },
  })
}

export function useSystemSettings() {
  return useQuery({
    queryKey: adminKeys.settings,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/admin/settings')
        const raw = unwrapEnvelope<Partial<SystemSettings>>(res.data)
        return {
          ...db.settings,
          ...raw,
          syncHealth: raw.syncHealth ?? db.settings.syncHealth,
        }
      } catch {
        return { ...db.settings }
      }
    },
  })
}

export function useUpdateSystemSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (
      payload: Partial<
        Pick<
          SystemSettings,
          | 'invitationExpiryHours'
          | 'apiSyncIntervalHours'
          | 'enableAiDeepSearch'
          | 'enableAiChatbot'
          | 'aiDisclaimerText'
        >
      >,
    ) => {
      try {
        const res = await apiClient.patch('/admin/settings', {
          settings: {
            invitation_token_expiry_hours: payload.invitationExpiryHours,
            api_sync_interval_hours: payload.apiSyncIntervalHours,
            enable_ai_deep_search: payload.enableAiDeepSearch,
            enable_ai_chatbot: payload.enableAiChatbot,
            ai_disclaimer_text: payload.aiDisclaimerText,
          },
        })
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to update settings'))
        }
        Object.assign(db.settings, payload)
        return { ...db.settings }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.settings })
    },
  })
}

export function useTriggerUniversitySync() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ actorId, actorName }: { actorId: string; actorName: string }) => {
      try {
        const res = await apiClient.post('/admin/universities/sync', {
          countries: ['United Kingdom', 'Canada', 'Germany'],
        })
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'University sync failed'))
        }
        const now = new Date().toISOString()
        db.settings.lastUniversitySyncAt = now
        db.settings.syncHealth = db.settings.syncHealth.map((s) => ({
          ...s,
          lastSync: now,
        }))
        db.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorId,
          actorName,
          actorRole: 'SUPER_ADMIN',
          action: 'UNIVERSITY_SYNC_TRIGGERED',
          entityType: 'System',
          entityId: 'manual-sync',
          metadata: { providers: 'Hipo, Univs, DEQAR, Edlink' },
          createdAt: now,
        })
        return { ...db.settings }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.settings })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}
