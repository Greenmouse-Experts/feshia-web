import { Badge, type BadgeProps } from '@/components/ui/badge'

const STATUS_VARIANTS: Record<string, BadgeProps['variant']> = {
  'New Lead': 'info',
  Contacted: 'accent',
  'Contact Attempted': 'secondary',
  'Awaiting Response': 'warning',
  'Follow-up Required': 'warning',
  Interested: 'info',
  Qualified: 'success',
  Transferred: 'default',
  'Transferred to Application Admin': 'default',
  'Not Interested': 'destructive',
  Closed: 'secondary',
  'Not Invited': 'secondary',
  'Invitation Sent': 'info',
  Registered: 'success',
  'Invitation Expired': 'destructive',
  PENDING: 'warning',
  NOT_REQUESTED: 'secondary',
  WAIVED: 'info',
  CONFIRMED: 'success',
  PAID: 'success',
  ACCEPTED: 'success',
  APPROVED: 'success',
  ACTIVE: 'success',
  HEALTHY: 'success',
  SUCCESS: 'success',
  DELIVERED: 'success',
  RESCHEDULED: 'info',
  PENDING_REVIEW: 'warning',
  SUSPENDED: 'warning',
  DRAFT: 'secondary',
  SKIPPED: 'secondary',
  CANCELLED: 'destructive',
  REJECTED: 'destructive',
  INACTIVE: 'destructive',
  DEGRADED: 'destructive',
  FAILED: 'destructive',
  'Handover Accepted': 'info',
  'Initial Consultation': 'info',
  'Documents Requested': 'warning',
  'Documents Received': 'info',
  'Application Preparation': 'accent',
  'Application Submitted': 'accent',
  'Awaiting University Decision': 'info',
  'Awaiting Institution Decision': 'info',
  'Offer Received': 'success',
  'Tuition Deposit Paid': 'success',
  'Additional Requirements Pending': 'warning',
  'Visa Submitted': 'accent',
  'Visa Granted': 'success',
  'Visa Rejection': 'destructive',
  'Predeparture Briefing': 'info',
  'Visa Guidance': 'accent',
  'Admission Completed': 'success',
  'Re-application': 'warning',
  'Not Proceeding': 'destructive',
  'Received — Pending Advisor Review': 'info',
  'Advisor Contacted': 'accent',
  'Follow-up Active': 'warning',
  'Qualified for Application Support': 'success',
  'In Application Review': 'info',
}

const STATUS_LABELS: Record<string, string> = {
  'Transferred to Application Admin': 'Transferred',
  NOT_REQUESTED: 'Not Requested',
  WAIVED: 'Waived',
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const variant = STATUS_VARIANTS[status] ?? 'secondary'
  const label = STATUS_LABELS[status] ?? status
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  )
}
