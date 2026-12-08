import { createFileRoute } from '@tanstack/react-router'
import { NotificationsView } from '@/components/shared/NotificationsView'

export const Route = createFileRoute('/applications/notifications')({
  component: NotificationsView,
})
