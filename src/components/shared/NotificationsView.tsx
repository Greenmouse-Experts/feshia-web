import { useState } from 'react'
import { Bell, Check, CheckCheck, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { toast } from 'sonner'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsPage,
} from '@/api/notificationsApi'
import { extract_message } from '@/api/client'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDateTime } from '@/lib/utils'

export function NotificationsView() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, isError, error, refetch } = useNotificationsPage({
    role: user?.role,
    page,
    limit: 20,
    search,
  })
  const markReadMutation = useMarkNotificationRead(user?.role)
  const markAllMutation = useMarkAllNotificationsRead(user?.role)

  if (isLoading) return <PageLoader label="Loading notifications..." />

  const allItems = data?.items ?? []
  const meta = data?.meta ?? {
    total: allItems.length,
    page,
    limit: 20,
    totalPages: 1,
    unreadCount: allItems.filter((n) => !n.isRead).length,
  }
  const unreadCount = meta.unreadCount
  const visible = filter === 'unread' ? allItems.filter((n) => !n.isRead) : allItems

  const handleMarkAllRead = async () => {
    try {
      await markAllMutation.mutateAsync()
      toast.success('All notifications marked as read')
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
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Notifications"
        description="Role-scoped updates for enquiries, handovers, appointments, and platform activity."
        actions={
          unreadCount > 0 ? (
            <Button
              size="sm"
              variant="outline"
              disabled={markAllMutation.isPending}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read ({unreadCount})
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread')}>
          <TabsList>
            <TabsTrigger value="all">All ({meta.total})</TabsTrigger>
            <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search notifications..."
            className="pl-9"
          />
        </div>
      </div>

      {isError ? (
        <ErrorState
          title="Unable to load notifications"
          error={error}
          onRetry={() => refetch()}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No notifications"
          description={
            filter === 'unread'
              ? 'You have read all your notifications.'
              : search.trim()
                ? 'No notifications match your search query.'
                : 'No notifications have been recorded for your role yet.'
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <Card
              key={item.id}
              className={item.isRead ? '' : 'border-accent/40 bg-secondary/30'}
            >
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      item.isRead
                        ? 'bg-muted text-muted-foreground'
                        : 'bg-accent/15 text-accent'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      {!item.isRead && <Badge variant="accent">Unread</Badge>}
                      <Badge variant="outline" className="text-[10px]">
                        {item.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </div>

                {!item.isRead && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={markReadMutation.isPending}
                    onClick={() => handleMarkRead(item.id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark Read
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={meta.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={meta.page >= meta.totalPages}
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
