import { CheckCircle2, Inbox, Send, UserCheck, Users } from 'lucide-react'
import { StatCard } from '@/components/data-display/StatCard'

interface LeadStatsProps {
  stats: {
    total: number
    newLeads: number
    contacted: number
    qualified: number
    transferred: number
    registered: number
  }
}

export function LeadStats({ stats }: LeadStatsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <StatCard label="Total Enquiries" value={stats.total} icon={Users} />
      <StatCard label="New Leads" value={stats.newLeads} icon={Inbox} />
      <StatCard label="Qualified" value={stats.qualified} icon={CheckCircle2} />
      <StatCard label="Transferred" value={stats.transferred} icon={Send} />
      <StatCard label="Registered" value={stats.registered} icon={UserCheck} />
    </div>
  )
}
