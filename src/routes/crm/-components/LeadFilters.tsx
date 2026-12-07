import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface LeadFiltersProps {
  search: string
  status: string
  source: string
  onChange: (next: { search?: string; status?: string; source?: string }) => void
}

const LEAD_STATUSES = [
  'ALL',
  'New Lead',
  'Contact Attempted',
  'Contacted',
  'Awaiting Response',
  'Follow-up Required',
  'Interested',
  'Qualified',
  'Transferred to Application Admin',
  'Not Interested',
  'Closed',
]

const SOURCES = [
  'ALL',
  'UNIVERSITY_KNOW_MORE',
  'TALK_TO_CONSULTANT',
  'AI_SEARCH',
  'AI_CHATBOT',
  'CONTACT_US',
  'DESTINATION_PAGE',
]

export function LeadFilters({ search, status, source, onChange }: LeadFiltersProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
      <div className="relative flex-1">
        <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onChange({ search: e.target.value })}
          placeholder="Search by name, email, phone, or reference..."
          className="pl-9"
        />
      </div>
      <div className="w-full sm:w-52">
        <Select value={status} onValueChange={(v) => onChange({ status: v })}>
          <SelectTrigger>
            <SelectValue placeholder="Lead Status" />
          </SelectTrigger>
          <SelectContent>
            {LEAD_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s === 'ALL' ? 'All Statuses' : s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="w-full sm:w-52">
        <Select value={source} onValueChange={(v) => onChange({ source: v })}>
          <SelectTrigger>
            <SelectValue placeholder="Lead Source" />
          </SelectTrigger>
          <SelectContent>
            {SOURCES.map((s) => (
              <SelectItem key={s} value={s}>
                {s === 'ALL' ? 'All Sources' : s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
