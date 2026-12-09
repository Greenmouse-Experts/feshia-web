import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Bell, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useRoleNotifications,
} from '@/api/notificationsApi'
import { extract_message } from '@/api/client'
import { ErrorState } from '@/components/layout/ErrorState'
import { useAuth } from '@/store/authStore'
import { formatDateTime } from '@/lib/utils'

interface NotificationsPopoverProps {
  notificationsTo?: string
}

export function NotificationsPopover({ notificationsTo }: NotificationsPopoverProps) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const notificationsQuery = useRoleNotifications(user?.role)
  const markReadMutation = useMarkNotificationRead(user?.role)
  const markAllMutation = useMarkAllNotificationsRead(user?.role)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const items = notificationsQuery.data ?? []
  const unreadCount = items.filter((n) => !n.isRead).length

  const handleMarkAllRead = async () => {
    try {
      await markAllMutation.mutateAsync()
    } catch (err) {
      toast.error(extract_message(err, 'Failed to mark notifications read'))
    }
  }

  const handleMarkRead = async (id: string) => {
    try {
      await markReadMutation.mutateAsync(id)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to mark notification read'))
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
        aria-label="Toggle notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-border bg-card shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-foreground">Notifications</p>
              <p className="text-xs text-muted-foreground">
                {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllMutation.isPending}
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-border overflow-y-auto">
            {notificationsQuery.isLoading ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                Loading notifications...
              </p>
            ) : notificationsQuery.isError ? (
              <ErrorState
                className="m-3 rounded-lg px-4 py-6"
                title="Unable to load notifications"
                error={notificationsQuery.error}
                onRetry={() => notificationsQuery.refetch()}
              />
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                You are all caught up!
              </p>
            ) : (
              items.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={markReadMutation.isPending}
                  onClick={() => {
                    if (!item.isRead) void handleMarkRead(item.id)
                  }}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/60 cursor-pointer ${
                    !item.isRead ? 'bg-secondary/40' : ''
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.isRead ? 'bg-transparent' : 'bg-accent'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          {notificationsTo && (
            <div className="border-t border-border bg-muted/40 px-4 py-2.5 text-center">
              <Link
                to={notificationsTo}
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-accent hover:underline"
              >
                View All Notifications →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
