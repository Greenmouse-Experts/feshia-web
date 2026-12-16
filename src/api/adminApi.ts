import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  extractPaginationMeta,
  extract_message,
  unwrapEnvelope,
} from './client'
import { downloadPaymentReceipt } from '@/lib/paystack'
import { extractTargetIntakes, fetchPublicCountriesDirectory, publicKeys } from './publicApi'
import { normalizePaymentRecord, type RawPaymentRecord } from './studentApi'
import type {
  CreateTargetIntakePayload,
  AuditLog,
  PaginatedResult,
  PaymentConfig,
  PaymentStats,
  PaymentStatsPeriod,
  StudentPayment,
  SyncProviderHealthItem,
  SyncProviderStatus,
  SyncRecentSourceItem,
  SystemSettings,
  TargetIntake,
  TuitionFeeInput,
  TuitionFeeRecord,
  University,
  UpdateTargetIntakePayload,
  User,
  UserRole,
  UserStatus,
} from './types'

export interface AdminUniversitiesFilters {
  search?: string
  country?: string
  featured?: boolean
  page?: number
  limit?: number
}

export const adminKeys = {
  all: ['admin'] as const,
  users: ['admin', 'users'] as const,
  universities: (filters?: AdminUniversitiesFilters) =>
    ['admin', 'universities', filters] as const,
  auditLogs: (filters?: { role?: string; search?: string; page?: number }) =>
    ['admin', 'audit-logs', filters] as const,
  reports: ['admin', 'reports'] as const,
  settings: ['admin', 'settings'] as const,
  intakes: ['admin', 'intakes'] as const,
  paymentSettings: ['admin', 'payment-settings'] as const,
  applicationPaymentSettings: ['admin', 'application-payment-settings'] as const,
  payments: (filters?: { page?: number; limit?: number; search?: string; status?: string }) =>
    ['admin', 'payments', filters] as const,
  paymentDetail: (paymentId: string) => ['admin', 'payment', paymentId] as const,
  paymentStats: (period: PaymentStatsPeriod) => ['admin', 'payment-stats', period] as const,
}

export function useAdminUsers() {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/admin/users')
        return unwrapEnvelope<User[]>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load users'))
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
        throw new Error(extract_message(err, 'Failed to create user'))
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
        throw new Error(extract_message(err, 'Failed to update user status'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      userId,
      name,
      phone,
      role,
    }: {
      userId: string
      name: string
      phone: string
      role: UserRole
    }) => {
      try {
        const res = await apiClient.patch(`/admin/users/${userId}`, {
          name,
          phone,
          role,
        })
        return unwrapEnvelope<User>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update user'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useDeleteAdminUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      try {
        const res = await apiClient.delete(`/admin/users/${userId}`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to delete user'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useResendUserVerification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      try {
        const res = await apiClient.post(`/admin/users/${userId}/resend-verification`)
        return unwrapEnvelope<{ message?: string }>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to resend verification email'))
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

export function useAuditLogs(roleFilter = 'ALL', page = 1, search = '') {
  return useQuery({
    queryKey: adminKeys.auditLogs({ role: roleFilter, search, page }),
    queryFn: async (): Promise<AuditLogsPageResult> => {
      try {
        const res = await apiClient.get('/admin/audit-logs', {
          params: {
            role: roleFilter !== 'ALL' ? roleFilter : undefined,
            search: search.trim() || undefined,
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
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load audit logs'))
      }
    },
  })
}

interface RawSyncProvider {
  provider?: string
  status?: SyncProviderStatus
  fetched?: number
  upserted?: number
  recordsCount?: number
  lastRunAt?: string
  lastSyncedAt?: string
  lastSync?: string
  durationMs?: number
  rateLimited?: boolean
  error?: string
}

interface RawSyncHealthBlock {
  providers?: RawSyncProvider[]
  lastSyncedAt?: string | null
  totalUpserted?: number
}

interface RawSyncHealthResponse {
  cachedUniversities?: number
  lastSyncedAt?: string | null
  providerHealth?: RawSyncHealthBlock
  recentSources?: Array<Partial<SyncRecentSourceItem>>
}

function normalizeSyncHealthPayload(
  syncRaw?: RawSyncHealthResponse,
  fallbackHealth?: RawSyncHealthBlock,
) {
  const providers = syncRaw?.providerHealth?.providers ?? fallbackHealth?.providers ?? []
  const lastSyncedAt =
    syncRaw?.lastSyncedAt ??
    syncRaw?.providerHealth?.lastSyncedAt ??
    fallbackHealth?.lastSyncedAt ??
    null

  const syncHealth: SyncProviderHealthItem[] = providers.map((p) => ({
    provider: p.provider ?? 'Directory Sync',
    status: p.status ?? 'HEALTHY',
    recordsCount: p.upserted ?? p.fetched ?? p.recordsCount ?? 0,
    fetched: p.fetched,
    upserted: p.upserted,
    durationMs: p.durationMs,
    rateLimited: p.rateLimited,
    error: p.error,
    lastSync: p.lastRunAt ?? p.lastSyncedAt ?? p.lastSync ?? lastSyncedAt ?? new Date().toISOString(),
  }))

  const recentSources: SyncRecentSourceItem[] = (syncRaw?.recentSources ?? [])
    .filter((s): s is Partial<SyncRecentSourceItem> & { provider: string; sourceUrl: string } =>
      Boolean(s.provider && s.sourceUrl),
    )
    .map((s, idx) => ({
      id: s.id ?? `src-${idx}`,
      universityId: s.universityId ?? '',
      provider: s.provider,
      sourceUrl: s.sourceUrl,
      lastSyncedAt: s.lastSyncedAt ?? lastSyncedAt ?? new Date().toISOString(),
    }))

  const totalUpserted =
    syncRaw?.providerHealth?.totalUpserted ??
    fallbackHealth?.totalUpserted ??
    syncHealth.reduce((sum, p) => sum + (p.upserted ?? p.recordsCount ?? 0), 0)

  return {
    cachedUniversities: syncRaw?.cachedUniversities ?? 0,
    lastSyncedAt,
    syncHealth,
    recentSources,
    totalUpserted,
  }
}

export interface AdminReportsData {
  totalEnquiries: number
  invitationsSent: number
  invitationsUsed: number
  registeredStudentsLinked: number
  transferredApplications: number
  byStatus: Record<string, number>
  bySource: Record<string, number>
  applicationsTotal: number
  applicationsByStage: Record<string, number>
  cachedUniversities: number
  lastSyncedAt: string | null
  syncHealth: SyncProviderHealthItem[]
  recentSources: SyncRecentSourceItem[]
}

export function useAdminReports() {
  return useQuery({
    queryKey: adminKeys.reports,
    queryFn: async (): Promise<AdminReportsData> => {
      try {
        const [leadsRes, convRes, appsRes, syncRes] = await Promise.all([
          apiClient.get('/admin/reports/leads'),
          apiClient.get('/admin/reports/conversions'),
          apiClient.get('/admin/reports/applications'),
          apiClient.get('/admin/reports/sync-health'),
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
        const appsData = unwrapEnvelope<{
          total?: number
          byStage?: Record<string, number>
        }>(appsRes.data)
        const syncData = unwrapEnvelope<RawSyncHealthResponse>(syncRes.data)
        const normalizedSync = normalizeSyncHealthPayload(syncData)

        return {
          totalEnquiries: convData?.totalEnquiries ?? leadsData?.total ?? 0,
          invitationsSent: convData?.invitationsSent ?? 0,
          invitationsUsed: convData?.invitationsUsed ?? 0,
          registeredStudentsLinked: convData?.registeredStudentsLinked ?? 0,
          transferredApplications: convData?.transferredApplications ?? 0,
          byStatus: leadsData?.byStatus ?? {},
          bySource: leadsData?.bySource ?? {},
          applicationsTotal: appsData?.total ?? 0,
          applicationsByStage: appsData?.byStage ?? {},
          cachedUniversities: normalizedSync.cachedUniversities,
          lastSyncedAt: normalizedSync.lastSyncedAt,
          syncHealth: normalizedSync.syncHealth,
          recentSources: normalizedSync.recentSources,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load admin reports'))
      }
    },
  })
}

export interface LiveAdminSettings {
  invitation_token_expiry_hours: number
  university_sync_countries: string[]
  cachedUniversities: number
  totalUpserted: number
  syncHealth: SystemSettings['syncHealth']
  recentSources: SyncRecentSourceItem[]
  lastUniversitySyncAt: string | null
}

export function useSystemSettings() {
  return useQuery({
    queryKey: adminKeys.settings,
    queryFn: async (): Promise<LiveAdminSettings> => {
      try {
        const [settingsRes, syncRes] = await Promise.all([
          apiClient.get('/admin/settings'),
          apiClient.get('/admin/reports/sync-health'),
        ])
        const raw = unwrapEnvelope<{
          invitation_token_expiry_hours?: number
          university_sync_countries?: string[]
          university_sync_health?: RawSyncHealthBlock
        }>(settingsRes.data)
        const syncRaw = unwrapEnvelope<RawSyncHealthResponse>(syncRes.data)
        const normalizedSync = normalizeSyncHealthPayload(syncRaw, raw?.university_sync_health)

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
          cachedUniversities: normalizedSync.cachedUniversities,
          totalUpserted: normalizedSync.totalUpserted,
          syncHealth: normalizedSync.syncHealth,
          recentSources: normalizedSync.recentSources,
          lastUniversitySyncAt: normalizedSync.lastSyncedAt,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load system settings'))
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
        throw new Error(extract_message(err, 'Failed to update settings'))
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
        throw new Error(extract_message(err, 'University sync failed'))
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
        throw new Error(extract_message(err, 'Reindex embeddings failed'))
      }
    },
  })
}

function normalizeUniversityItem(u: University): University {
  return {
    ...u,
    stateProvince: u.stateProvince ?? null,
    website: u.website ?? null,
    domain: u.domain ?? null,
    overview: u.overview ?? null,
    logoUrl: u.logoUrl ?? null,
    isFeatured: Boolean(u.isFeatured),
    sources: Array.isArray(u.sources) ? u.sources : [],
    programmes: Array.isArray(u.programmes) ? u.programmes : [],
  }
}

export function useAdminUniversities(filters?: AdminUniversitiesFilters) {
  const page = filters?.page && filters.page >= 1 ? filters.page : 1
  const limit = filters?.limit && filters.limit >= 1 ? filters.limit : 20

  return useQuery({
    queryKey: adminKeys.universities(filters),
    queryFn: async (): Promise<PaginatedResult<University>> => {
      try {
        const res = await apiClient.get('/public/universities', {
          params: {
            search: filters?.search?.trim() || undefined,
            country:
              filters?.country && filters.country !== 'ALL' ? filters.country : undefined,
            featured: filters?.featured ? true : undefined,
            page,
            limit,
          },
        })
        const list = unwrapEnvelope<University[]>(res.data)
        const items = Array.isArray(list) ? list.map(normalizeUniversityItem) : []
        return {
          items,
          meta: extractPaginationMeta(res.data, page, limit, items.length),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load universities'))
      }
    },
  })
}

export function useAdminCountries() {
  return useQuery({
    queryKey: ['public', 'countries', 'names'] as const,
    queryFn: async (): Promise<string[]> => {
      const res = await fetchPublicCountriesDirectory()
      return Array.from(new Set(res.countries)).sort((a, b) => a.localeCompare(b))
    },
  })
}

export function useToggleUniversityFeatured() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      universityId,
      isFeatured,
    }: {
      universityId: string
      isFeatured: boolean
    }) => {
      try {
        const res = await apiClient.patch(
          `/admin/universities/${encodeURIComponent(universityId)}/featured`,
          { isFeatured },
        )
        return unwrapEnvelope<University>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update featured status'))
      }
    },
    onMutate: async ({ universityId, isFeatured }) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'universities'] })
      const previousEntries = queryClient.getQueriesData<PaginatedResult<University>>({
        queryKey: ['admin', 'universities'],
      })
      queryClient.setQueriesData<PaginatedResult<University>>(
        { queryKey: ['admin', 'universities'] },
        (old) => {
          if (!old) return old
          return {
            ...old,
            items: old.items.map((u) =>
              u.id === universityId ? { ...u, isFeatured } : u,
            ),
          }
        },
      )
      return { previousEntries }
    },
    onError: (_err, _vars, context) => {
      context?.previousEntries.forEach(([key, data]) => {
        if (data !== undefined) {
          queryClient.setQueryData(key, data)
        }
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'universities'] })
      queryClient.invalidateQueries({ queryKey: ['public', 'universities'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

function invalidateTuitionFeeQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['admin', 'universities'] })
  queryClient.invalidateQueries({ queryKey: ['public', 'universities'] })
  queryClient.invalidateQueries({ queryKey: ['public', 'university'] })
}

export function useCreateTuitionFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      programmeId,
      ...input
    }: { programmeId: string } & TuitionFeeInput) => {
      try {
        const res = await apiClient.post(
          `/admin/programmes/${encodeURIComponent(programmeId)}/tuition-fees`,
          {
            academicYear: input.academicYear.trim(),
            studentCategory: input.studentCategory,
            amount: input.amount,
            currency: input.currency,
            feePeriod: input.feePeriod,
            sourceUrl: input.sourceUrl?.trim() || undefined,
            markVerified: input.markVerified,
          },
        )
        return unwrapEnvelope<TuitionFeeRecord>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to add tuition fee'))
      }
    },
    onSuccess: () => invalidateTuitionFeeQueries(queryClient),
  })
}

export function useUpdateTuitionFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: { id: string } & TuitionFeeInput) => {
      try {
        const res = await apiClient.patch(
          `/admin/tuition-fees/${encodeURIComponent(id)}`,
          {
            academicYear: input.academicYear.trim(),
            studentCategory: input.studentCategory,
            amount: input.amount,
            currency: input.currency,
            feePeriod: input.feePeriod,
            sourceUrl: input.sourceUrl?.trim() || undefined,
            markVerified: input.markVerified,
          },
        )
        return unwrapEnvelope<TuitionFeeRecord>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update tuition fee'))
      }
    },
    onSuccess: () => invalidateTuitionFeeQueries(queryClient),
  })
}

export function useDeleteTuitionFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        const res = await apiClient.delete(`/admin/tuition-fees/${encodeURIComponent(id)}`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to delete tuition fee'))
      }
    },
    onSuccess: () => invalidateTuitionFeeQueries(queryClient),
  })
}

function normalizeFeeConfig(
  raw: Partial<PaymentConfig> | undefined,
  fallbackDescription: string,
): PaymentConfig {
  return {
    enabled: Boolean(raw?.enabled),
    amount: typeof raw?.amount === 'number' ? raw.amount : Number(raw?.amount ?? 0),
    currency: raw?.currency ?? 'NGN',
    description: raw?.description ?? fallbackDescription,
    publicKeyConfigured: Boolean(raw?.publicKeyConfigured ?? raw?.publicKey),
    publicKey: raw?.publicKey ?? null,
  }
}

export function usePaymentSettings() {
  return useQuery({
    queryKey: adminKeys.paymentSettings,
    queryFn: async (): Promise<PaymentConfig> => {
      try {
        const res = await apiClient.get('/admin/payment-settings')
        const raw = unwrapEnvelope<Partial<PaymentConfig>>(res.data)
        return normalizeFeeConfig(raw, 'FESHIA Application Processing Fee')
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load payment settings'))
      }
    },
  })
}

export function useApplicationPaymentSettings() {
  return useQuery({
    queryKey: adminKeys.applicationPaymentSettings,
    queryFn: async (): Promise<PaymentConfig> => {
      try {
        const res = await apiClient.get('/admin/application-payment-settings')
        const raw = unwrapEnvelope<Partial<PaymentConfig>>(res.data)
        return normalizeFeeConfig(raw, 'FESHIA University Application Fee')
      } catch (err) {
        throw new Error(
          extract_message(err, 'Failed to load application payment settings'),
        )
      }
    },
  })
}

export function useUpdatePaymentSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      enabled: boolean
      amount: number
      currency: string
      description: string
    }) => {
      try {
        const res = await apiClient.patch('/admin/payment-settings', {
          enabled: payload.enabled,
          amount: Number(payload.amount),
          currency: payload.currency,
          description: payload.description.trim(),
        })
        return unwrapEnvelope<PaymentConfig>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to save payment settings'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.paymentSettings })
      queryClient.invalidateQueries({ queryKey: ['payments', 'config'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useUpdateApplicationPaymentSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      enabled: boolean
      amount: number
      currency: string
      description: string
    }) => {
      try {
        const res = await apiClient.patch('/admin/application-payment-settings', {
          enabled: payload.enabled,
          amount: Number(payload.amount),
          currency: payload.currency,
          description: payload.description.trim(),
        })
        return unwrapEnvelope<PaymentConfig>(res.data)
      } catch (err) {
        throw new Error(
          extract_message(err, 'Failed to save application payment settings'),
        )
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.applicationPaymentSettings })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}

export function useAdminPaymentStats(period: PaymentStatsPeriod = 'all_time') {
  return useQuery({
    queryKey: adminKeys.paymentStats(period),
    queryFn: async (): Promise<PaymentStats> => {
      try {
        const res = await apiClient.get('/payments/stats', {
          params: { period },
        })
        const raw = unwrapEnvelope<{
          configuredFee?: { enabled?: boolean; amount?: number; currency?: string }
          transactions?: {
            total?: number
            byStatus?: Record<string, number>
            paidRate?: number
          }
          revenue?: {
            currency?: string
            amount?: number
            paidCount?: number
            averagePayment?: { amount?: number } | null
            outstanding?: { amount?: number; pendingCount?: number }
            growthPercent?: number | null
          }
          timeseries?: Array<{
            period?: string
            revenue?: number
            paidCount?: number
            transactions?: number
          }>
          generatedAt?: string
        }>(res.data)
        const byStatus = raw.transactions?.byStatus ?? {}
        const toNumber = (value: unknown) =>
          typeof value === 'number' && Number.isFinite(value) ? value : 0
        return {
          totalTransactions: toNumber(raw.transactions?.total),
          paidCount: toNumber(byStatus.PAID ?? byStatus.SUCCESS ?? raw.revenue?.paidCount),
          pendingCount: toNumber(byStatus.PENDING ?? raw.revenue?.outstanding?.pendingCount),
          failedCount: toNumber(byStatus.FAILED ?? byStatus.CANCELLED),
          paidRate: toNumber(raw.transactions?.paidRate),
          revenueAmount: toNumber(raw.revenue?.amount),
          revenueCurrency: raw.revenue?.currency ?? raw.configuredFee?.currency ?? 'NGN',
          revenuePaidCount: toNumber(raw.revenue?.paidCount),
          averagePaymentAmount:
            typeof raw.revenue?.averagePayment?.amount === 'number'
              ? raw.revenue.averagePayment.amount
              : null,
          outstandingAmount: toNumber(raw.revenue?.outstanding?.amount),
          outstandingCount: toNumber(raw.revenue?.outstanding?.pendingCount),
          growthPercent:
            typeof raw.revenue?.growthPercent === 'number' ? raw.revenue.growthPercent : null,
          configuredFee: {
            enabled: Boolean(raw.configuredFee?.enabled),
            amount: toNumber(raw.configuredFee?.amount),
            currency: raw.configuredFee?.currency ?? 'NGN',
          },
          timeseries: (raw.timeseries ?? []).map((point) => ({
            period: point.period ?? '',
            revenue: toNumber(point.revenue),
            paidCount: toNumber(point.paidCount),
            transactions: toNumber(point.transactions),
          })),
          generatedAt: raw.generatedAt ?? null,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load payment statistics'))
      }
    },
  })
}

export function useAdminPayments(filters?: {
  page?: number
  limit?: number
  search?: string
  status?: string
}) {
  const page = filters?.page && filters.page >= 1 ? filters.page : 1
  const limit = filters?.limit && filters.limit >= 1 ? filters.limit : 20
  return useQuery({
    queryKey: adminKeys.payments({ ...filters, page, limit }),
    queryFn: async (): Promise<PaginatedResult<StudentPayment>> => {
      try {
        const res = await apiClient.get('/payments', {
          params: {
            page,
            limit,
            search: filters?.search?.trim() || undefined,
            status: filters?.status && filters.status !== 'ALL' ? filters.status : undefined,
          },
        })
        const raw = unwrapEnvelope<
          RawPaymentRecord[] | { items?: RawPaymentRecord[]; payments?: RawPaymentRecord[] }
        >(res.data)
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.items)
            ? raw.items
            : Array.isArray(raw?.payments)
              ? raw.payments
              : []
        const items = list.map(normalizePaymentRecord)
        return {
          items,
          meta: extractPaginationMeta(res.data, page, limit, items.length),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load payments'))
      }
    },
  })
}

export function useAdminPaymentDetail(paymentId: string | null) {
  return useQuery({
    queryKey: adminKeys.paymentDetail(paymentId ?? ''),
    enabled: Boolean(paymentId),
    queryFn: async (): Promise<StudentPayment> => {
      try {
        const res = await apiClient.get(`/payments/${encodeURIComponent(paymentId ?? '')}`)
        const raw = unwrapEnvelope<RawPaymentRecord | { payment?: RawPaymentRecord }>(res.data)
        const source =
          raw && typeof raw === 'object' && 'payment' in raw && raw.payment
            ? raw.payment
            : (raw as RawPaymentRecord)
        return normalizePaymentRecord(source)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load payment details'))
      }
    },
  })
}

export async function downloadAdminPaymentReceipt(paymentId: string, reference?: string) {
  await downloadPaymentReceipt(
    `/payments/${encodeURIComponent(paymentId)}/receipt`,
    reference || paymentId,
  )
}

export function useAdminIntakes() {
  return useQuery({
    queryKey: adminKeys.intakes,
    queryFn: async (): Promise<TargetIntake[]> => {
      try {
        const res = await apiClient.get('/admin/intakes')
        return extractTargetIntakes(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load target intakes'))
      }
    },
  })
}

export function useCreateAdminIntake() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateTargetIntakePayload): Promise<TargetIntake> => {
      try {
        const res = await apiClient.post('/admin/intakes', payload)
        return unwrapEnvelope<TargetIntake>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to create target intake'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.intakes })
      queryClient.invalidateQueries({ queryKey: publicKeys.intakes })
    },
  })
}

export function useUpdateAdminIntake() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: UpdateTargetIntakePayload): Promise<TargetIntake> => {
      try {
        const res = await apiClient.patch(`/admin/intakes/${encodeURIComponent(id)}`, payload)
        return unwrapEnvelope<TargetIntake>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update target intake'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.intakes })
      queryClient.invalidateQueries({ queryKey: publicKeys.intakes })
    },
  })
}

export function useDeleteAdminIntake() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        await apiClient.delete(`/admin/intakes/${encodeURIComponent(id)}`)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to delete target intake'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.intakes })
      queryClient.invalidateQueries({ queryKey: publicKeys.intakes })
    },
  })
}
