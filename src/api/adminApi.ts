import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  extractApiError,
  isNetworkOrServerUnavailable,
  unwrapEnvelope,
} from './client'
import { db } from './mockDb'
import type { AuditLog, SystemSettings, User, UserRole, UserStatus } from './types'

export const adminKeys = {
  all: ['admin'] as const,
  users: ['admin', 'users'] as const,
  auditLogs: (filters?: { role?: string; page?: number }) =>
    ['admin', 'audit-logs', filters] as const,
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
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to load users'))
        }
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
      password: string
      actorId: string
      actorName: string
    }) => {
      try {
        const res = await apiClient.post('/admin/users', {
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          password: payload.password,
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
      nextStatus,
    }: {
      userId: string
      nextStatus: UserStatus
    }) => {
      try {
        const res = await apiClient.patch(`/admin/users/${userId}/status`, {
          status: nextStatus,
        })
        return unwrapEnvelope<User>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to update user status'))
        }
        const user = db.users.find((u) => u.id === userId)
        if (!user) throw new Error('User not found')
        user.status = nextStatus
        return user
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export interface AuditLogsPageResult {
  items: AuditLog[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export function useAuditLogs(roleFilter = 'ALL', page = 1) {
  return useQuery({
    queryKey: adminKeys.auditLogs({ role: roleFilter, page }),
    queryFn: async (): Promise<AuditLogsPageResult> => {
      try {
        const res = await apiClient.get('/admin/audit-logs', {
          params: {
            role: roleFilter !== 'ALL' ? roleFilter : undefined,
            page,
            limit: 25,
          },
        })
        const rawList = unwrapEnvelope<
          Array<
            Partial<AuditLog> & {
              actor?: { id?: string; name?: string; role?: UserRole }
            }
          >
        >(res.data)
        const items: AuditLog[] = (Array.isArray(rawList) ? rawList : []).map((l) => ({
          id: l.id ?? `aud-${Math.random()}`,
          actorId: l.actorId ?? l.actor?.id ?? '',
          actorName: l.actorName ?? l.actor?.name ?? 'System',
          actorRole: (l.actorRole ?? l.actor?.role ?? 'SUPER_ADMIN') as UserRole,
          action: l.action ?? 'ACTION',
          entityType: l.entityType ?? 'Entity',
          entityId: l.entityId ?? '',
          metadata: (l.metadata ?? {}) as Record<string, string>,
          createdAt: l.createdAt ?? new Date().toISOString(),
        }))
        const meta = (res.data as { meta?: AuditLogsPageResult['meta'] })?.meta ?? {
          total: items.length,
          page,
          limit: 25,
          totalPages: 1,
        }
        return { items, meta }
      } catch {
        const filtered =
          roleFilter !== 'ALL'
            ? db.auditLogs.filter((l) => l.actorRole === roleFilter)
            : [...db.auditLogs]
        return {
          items: filtered,
          meta: { total: filtered.length, page: 1, limit: 25, totalPages: 1 },
        }
      }
    },
  })
}

export interface AdminReportsData {
  totalEnquiries: number
  invitationsSent: number
  invitationsUsed: number
  registeredStudentsLinked: number
  transferredApplications: number
  byStatus: Record<string, number>
  bySource: Record<string, number>
}

export function useAdminReports() {
  return useQuery({
    queryKey: adminKeys.reports,
    queryFn: async (): Promise<AdminReportsData> => {
      try {
        const [leadsRes, convRes] = await Promise.all([
          apiClient.get('/admin/reports/leads'),
          apiClient.get('/admin/reports/conversions'),
        ])
        const leadsData = unwrapEnvelope<{
          total?: number
          byStatus?: Record<string, number>
          bySource?: Record<string, number>
        }>(leadsRes.data)
        const convData = unwrapEnvelope<{
          totalEnquiries?: number
          invitationsSent?: number
          invitationsUsed?: number
          registeredStudentsLinked?: number
          transferredApplications?: number
        }>(convRes.data)

        return {
          totalEnquiries: convData?.totalEnquiries ?? leadsData?.total ?? 0,
          invitationsSent: convData?.invitationsSent ?? 0,
          invitationsUsed: convData?.invitationsUsed ?? 0,
          registeredStudentsLinked: convData?.registeredStudentsLinked ?? 0,
          transferredApplications: convData?.transferredApplications ?? 0,
          byStatus: leadsData?.byStatus ?? {},
          bySource: leadsData?.bySource ?? {},
        }
      } catch {
        const byStatus: Record<string, number> = {}
        const bySource: Record<string, number> = {}
        db.enquiries.forEach((e) => {
          byStatus[e.leadStatus] = (byStatus[e.leadStatus] ?? 0) + 1
          bySource[e.source] = (bySource[e.source] ?? 0) + 1
        })
        return {
          totalEnquiries: db.enquiries.length,
          invitationsSent: db.invitations.length,
          invitationsUsed: db.invitations.filter((i) => i.status === 'USED').length,
          registeredStudentsLinked: db.enquiries.filter((e) => Boolean(e.studentUserId)).length,
          transferredApplications: db.transfers.length,
          byStatus,
          bySource,
        }
      }
    },
  })
}

export interface LiveAdminSettings {
  invitation_token_expiry_hours: number
  university_sync_countries: string[]
  syncHealth: SystemSettings['syncHealth']
  lastUniversitySyncAt: string
}

export function useSystemSettings() {
  return useQuery({
    queryKey: adminKeys.settings,
    queryFn: async (): Promise<LiveAdminSettings> => {
      try {
        const res = await apiClient.get('/admin/settings')
        const raw = unwrapEnvelope<{
          invitation_token_expiry_hours?: number
          university_sync_countries?: string[]
        }>(res.data)
        return {
          invitation_token_expiry_hours: raw?.invitation_token_expiry_hours ?? 72,
          university_sync_countries: raw?.university_sync_countries ?? [
            'United Kingdom',
            'United States',
            'Canada',
            'Germany',
            'China',
            'Russia',
          ],
          syncHealth: db.settings.syncHealth,
          lastUniversitySyncAt: db.settings.lastUniversitySyncAt,
        }
      } catch {
        return {
          invitation_token_expiry_hours: db.settings.invitationExpiryHours,
          university_sync_countries: [
            'United Kingdom',
            'United States',
            'Canada',
            'Germany',
            'China',
            'Russia',
          ],
          syncHealth: db.settings.syncHealth,
          lastUniversitySyncAt: db.settings.lastUniversitySyncAt,
        }
      }
    },
  })
}

export function useUpdateSystemSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      invitation_token_expiry_hours: number
      university_sync_countries: string[]
    }) => {
      try {
        const res = await apiClient.patch('/admin/settings', {
          settings: payload,
        })
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to update settings'))
        }
        db.settings.invitationExpiryHours = payload.invitation_token_expiry_hours
        return payload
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
    mutationFn: async ({ countries }: { countries: string[] }) => {
      try {
        const res = await apiClient.post('/admin/universities/sync', { countries })
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'University sync failed'))
        }
        return { synced: true, countries }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.settings })
      queryClient.invalidateQueries({ queryKey: ['public', 'universities'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useReindexEmbeddings() {
  return useMutation({
    mutationFn: async ({
      entityType = 'all',
      forceReindex = false,
    }: {
      entityType?: string
      forceReindex?: boolean
    }) => {
      try {
        const res = await apiClient.post('/admin/search/reindex-embeddings', {
          entityType,
          forceReindex,
        })
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Reindex embeddings failed'))
        }
        return { reindexed: true }
      }
    },
  })
}
