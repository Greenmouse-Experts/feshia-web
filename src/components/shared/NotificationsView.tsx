import { useState } from 'react'
import { Bell, Check, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useRoleNotifications,
} from '@/api/notificationsApi'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDateTime } from '@/lib/utils'

export function NotificationsView() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const { data: items, isLoading } = useRoleNotifications(user?.role)
  const markReadMutation = useMarkNotificationRead(user?.role)
  const markAllMutation = useMarkAllNotificationsRead(user?.role)

  if (isLoading) return <PageLoader label="Loading notifications..." />

  const allItems = items ?? []
  const unreadCount = allItems.filter((n) => !n.isRead).length
  const visible = filter === 'unread' ? allItems.filter((n) => !n.isRead) : allItems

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
              onClick={async () => {
                await markAllMutation.mutateAsync()
                toast.success('All notifications marked as read')
              }}
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read ({unreadCount})
            </Button>
          ) : undefined
        }
      />

      <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread')}>
        <TabsList>
          <TabsTrigger value="all">All ({allItems.length})</TabsTrigger>
          <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
        </TabsList>
      </Tabs>

      {visible.length === 0 ? (
        <EmptyState
          title="No notifications"
          description={
            filter === 'unread'
              ? 'You have read all your notifications.'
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
                    onClick={() => markReadMutation.mutate(item.id)}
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
    </div>
  )
}
