import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { authKeys } from './authApi'
import { apiClient, extract_message, unwrapEnvelope } from './client'
import type { NotificationItem, User, UserRole } from './types'

const USER_STORAGE_KEY = 'feshia_current_user'

export const notificationKeys = {
  all: ['notifications'] as const,
  byRole: (role: UserRole) => ['notifications', role] as const,
  paginated: (
    role: UserRole,
    params: { page: number; limit: number; search?: string },
  ) => ['notifications', role, 'paginated', params] as const,
}

export interface NotificationsMeta {
  total: number
  page: number
  limit: number
  totalPages: number
  unreadCount: number
}

export interface NotificationsPageResult {
  items: NotificationItem[]
  meta: NotificationsMeta
}

interface RawNotificationItem {
  id?: string
  recipientRole?: UserRole | 'ALL'
  role?: UserRole | 'ALL'
  type?: string
  title?: string
  message?: string
  body?: string
  referenceId?: string
  entityId?: string
  isRead?: boolean
  readAt?: string | null
  createdAt?: string
}

function normalizeNotification(
  raw: RawNotificationItem,
  fallbackRole?: UserRole,
): NotificationItem {
  return {
    id: raw.id ?? `notif-${Math.random().toString(36).slice(2)}`,
    recipientRole: raw.recipientRole ?? raw.role ?? fallbackRole ?? 'ALL',
    type: raw.type ?? 'NOTIFICATION',
    title: raw.title ?? 'Notification',
    message: raw.message ?? raw.body ?? '',
    referenceId: raw.referenceId ?? raw.entityId,
    isRead: typeof raw.isRead === 'boolean' ? raw.isRead : Boolean(raw.readAt),
    createdAt: raw.createdAt ?? new Date().toISOString(),
  }
}

async function fetchNotificationsPage({
  role,
  page = 1,
  limit = 20,
  search = '',
}: {
  role?: UserRole
  page?: number
  limit?: number
  search?: string
}): Promise<NotificationsPageResult> {
  try {
    const res = await apiClient.get('/notifications', {
      params: {
        page,
        limit,
        search: search.trim() || undefined,
      },
    })
    const rawList = unwrapEnvelope<RawNotificationItem[]>(res.data)
    const items = (Array.isArray(rawList) ? rawList : []).map((n) =>
      normalizeNotification(n, role),
    )
    const rawMeta = (res.data as { meta?: Partial<NotificationsMeta> })?.meta
    const total = rawMeta?.total ?? items.length
    const currentLimit = rawMeta?.limit ?? limit
    const meta: NotificationsMeta = {
      total,
      page: rawMeta?.page ?? page,
      limit: currentLimit,
      totalPages:
        rawMeta?.totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, currentLimit))),
      unreadCount: rawMeta?.unreadCount ?? items.filter((n) => !n.isRead).length,
    }
    return { items, meta }
  } catch (err) {
    throw new Error(extract_message(err, 'Failed to load notifications'))
  }
}

export function useRoleNotifications(role?: UserRole) {
  return useQuery({
    queryKey: role ? notificationKeys.byRole(role) : notificationKeys.all,
    enabled: Boolean(role),
    queryFn: async (): Promise<NotificationItem[]> => {
      const result = await fetchNotificationsPage({ role, page: 1, limit: 20 })
      return result.items
    },
  })
}

export function useNotificationsPage({
  role,
  page = 1,
  limit = 20,
  search = '',
}: {
  role?: UserRole
  page?: number
  limit?: number
  search?: string
}) {
  return useQuery({
    queryKey: role
      ? notificationKeys.paginated(role, { page, limit, search })
      : notificationKeys.all,
    enabled: Boolean(role),
    queryFn: () => fetchNotificationsPage({ role, page, limit, search }),
  })
}

export function useMarkNotificationRead(role?: UserRole) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (notificationId: string) => {
      try {
        const res = await apiClient.patch(`/notifications/${notificationId}/read`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to mark notification read'))
      }
    },
    onSuccess: () => {
      if (role) {
        queryClient.invalidateQueries({ queryKey: notificationKeys.byRole(role) })
      }
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}

export function useMarkAllNotificationsRead(role?: UserRole) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      try {
        const res = await apiClient.patch('/notifications/read-all')
        return unwrapEnvelope<{ markedCount?: number }>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to mark notifications read'))
      }
    },
    onSuccess: () => {
      if (role) {
        queryClient.invalidateQueries({ queryKey: notificationKeys.byRole(role) })
      }
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })
}

export interface UpdateAccountProfileInput {
  userId: string
  name?: string
  phone?: string
  currentPassword?: string
  newPassword?: string
}

function syncStoredUser(user: User) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
  }
}

export function useUpdateAccountProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      name,
      phone,
      currentPassword,
      newPassword,
    }: UpdateAccountProfileInput): Promise<User> => {
      const dto: {
        name?: string
        phone?: string
        currentPassword?: string
        newPassword?: string
      } = {}
      if (name !== undefined) dto.name = name
      if (phone !== undefined) dto.phone = phone
      if (currentPassword) dto.currentPassword = currentPassword
      if (newPassword) dto.newPassword = newPassword

      try {
        const res = await apiClient.patch('/auth/profile', dto)
        const updatedUser = unwrapEnvelope<User>(res.data)
        syncStoredUser(updatedUser)
        return updatedUser
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update profile'))
      }
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(authKeys.me, updatedUser)
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}
