import { createFileRoute } from '@tanstack/react-router'
import { AccountProfileSettings } from '@/components/shared/AccountProfileSettings'

export const Route = createFileRoute('/cms/profile')({
  component: AccountProfileSettings,
})
