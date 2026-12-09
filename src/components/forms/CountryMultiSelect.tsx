import { useEffect, useMemo, useRef, useState } from 'react'
import { countries } from 'countries-list'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const ALL_COUNTRY_NAMES = Object.values(countries)
  .map((c) => c.name)
  .sort((a, b) => a.localeCompare(b))

interface CountryMultiSelectProps {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  disabled?: boolean
  id?: string
}

export function CountryMultiSelect({
  value,
  onChange,
  placeholder = 'Select countries…',
  disabled = false,
  id,
}: CountryMultiSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const options = useMemo(() => {
    const known = new Set(ALL_COUNTRY_NAMES)
    const extras = value.filter((name) => !known.has(name))
    return extras.length > 0
      ? [...extras, ...ALL_COUNTRY_NAMES].sort((a, b) => a.localeCompare(b))
      : ALL_COUNTRY_NAMES
  }, [value])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((name) => name.toLowerCase().includes(q))
  }, [options, query])

  useEffect(() => {
    if (!open) return
    searchInputRef.current?.focus()

    function handleMouseDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const selectedSet = useMemo(() => new Set(value), [value])

  const toggleCountry = (country: string) => {
    if (selectedSet.has(country)) {
      onChange(value.filter((item) => item !== country))
    } else {
      onChange([...value, country])
    }
  }

  return (
    <div ref={containerRef} className="relative space-y-2">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          if (!disabled) {
            setOpen((prev) => !prev)
            setQuery('')
          }
        }}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
        )}
      >
        <span
          className={cn(
            'truncate',
            value.length === 0 && 'text-muted-foreground',
          )}
        >
          {value.length === 0
            ? placeholder
            : `${value.length} ${value.length === 1 ? 'country' : 'countries'} selected`}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((country) => (
            <span
              key={country}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-xs font-medium text-foreground"
            >
              <span>{country}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${country}`}
                onClick={() => toggleCountry(country)}
                className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute left-0 right-0 top-11 z-50 rounded-xl border border-border bg-popover text-popover-foreground shadow-lg">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search countries…"
              className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="listbox"
            aria-multiselectable="true"
            className="max-h-60 overflow-y-auto p-1"
          >
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                No matching countries
              </p>
            ) : (
              filtered.map((country) => {
                const isSelected = selectedSet.has(country)
                return (
                  <button
                    key={country}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => toggleCountry(country)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary cursor-pointer',
                      isSelected && 'bg-secondary/60 font-medium',
                    )}
                  >
                    <span className="truncate">{country}</span>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-accent" />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
