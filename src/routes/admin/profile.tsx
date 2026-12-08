import { createFileRoute } from '@tanstack/react-router'
import { AccountProfileSettings } from '@/components/shared/AccountProfileSettings'

export const Route = createFileRoute('/admin/profile')({
  component: AccountProfileSettings,
})
