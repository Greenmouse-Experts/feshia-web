import { CheckCircle2, Clock, FolderOpen, Inbox } from 'lucide-react'
import { StatCard } from '@/components/data-display/StatCard'

interface ApplicationStatsProps {
  stats: {
    pendingHandovers: number
    acceptedHandovers: number
    activeProcessing: number
    completed: number
  }
}

export function ApplicationStats({ stats }: ApplicationStatsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Pending Handovers" value={stats.pendingHandovers} icon={Inbox} />
      <StatCard label="Accepted Handovers" value={stats.acceptedHandovers} icon={Clock} />
      <StatCard label="Active Processing" value={stats.activeProcessing} icon={FolderOpen} />
      <StatCard label="Admission Completed" value={stats.completed} icon={CheckCircle2} />
    </div>
  )
}
