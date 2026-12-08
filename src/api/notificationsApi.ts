import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  extractApiError,
  isNetworkOrServerUnavailable,
  unwrapEnvelope,
} from './client'
import { db } from './mockDb'
import type { NotificationItem, User, UserRole } from './types'

export const notificationKeys = {
  all: ['notifications'] as const,
  byRole: (role: UserRole) => ['notifications', role] as const,
}

export function useRoleNotifications(role?: UserRole) {
  return useQuery({
    queryKey: role ? notificationKeys.byRole(role) : notificationKeys.all,
    enabled: Boolean(role),
    queryFn: async (): Promise<NotificationItem[]> => {
      try {
        const res = await apiClient.get('/notifications')
        return unwrapEnvelope<NotificationItem[]>(res.data)
      } catch {
        return db.notifications
          .filter((n) => n.recipientRole === role || n.recipientRole === 'ALL')
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      }
    },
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
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to mark notification read'))
        }
        const item = db.notifications.find((n) => n.id === notificationId)
        if (item) item.isRead = true
        return item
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
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to mark notifications read'))
        }
        db.notifications.forEach((n) => {
          if (n.recipientRole === role || n.recipientRole === 'ALL') {
            n.isRead = true
          }
        })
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

export function useUpdateAccountProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      userId,
      name,
      phone,
    }: {
      userId: string
      name: string
      phone: string
    }): Promise<User> => {
      try {
        const res = await apiClient.patch('/auth/profile', { name, phone })
        return unwrapEnvelope<User>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to update profile'))
        }
        const existing = db.users.find((u) => u.id === userId)
        if (!existing) throw new Error('User account not found')
        existing.name = name
        existing.phone = phone
        return { ...existing }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] })
    },
  })
}
