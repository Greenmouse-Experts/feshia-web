import { useMemo } from 'react'
import { Search } from 'lucide-react'
import { usePublicCountries } from '@/api/publicApi'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface UniversityFiltersProps {
  search: string
  country: string
  onSearchChange: (val: string) => void
  onCountryChange: (val: string) => void
}

const DEFAULT_COUNTRIES = [
  'United Kingdom',
  'United States of America',
  'Canada',
  'Germany',
  'China',
  'Russia',
]

export function UniversityFilters({
  search,
  country,
  onSearchChange,
  onCountryChange,
}: UniversityFiltersProps) {
  const { data: fetchedCountries } = usePublicCountries()

  const countryOptions = useMemo(() => {
    const base =
      fetchedCountries && fetchedCountries.length > 0 ? fetchedCountries : DEFAULT_COUNTRIES
    const list =
      country && country !== 'ALL' && !base.includes(country)
        ? [...base, country].sort((a, b) => a.localeCompare(b))
        : base
    return ['ALL', ...list]
  }, [fetchedCountries, country])

  return (
    <div className="mb-8 flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
      <div className="relative flex-1">
        <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search universities, programmes, or cities..."
          className="pl-9"
        />
      </div>
      <div className="w-full sm:w-64">
        <Select value={country} onValueChange={onCountryChange}>
          <SelectTrigger>
            <SelectValue placeholder="Filter by country" />
          </SelectTrigger>
          <SelectContent>
            {countryOptions.map((c) => (
              <SelectItem key={c} value={c}>
                {c === 'ALL' ? 'All Countries' : c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
