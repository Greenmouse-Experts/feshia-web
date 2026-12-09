import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Loader2, RotateCcw, Search, X } from 'lucide-react'
import { extract_message } from '@/api/client'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface ComboboxOption {
  value: string
  label: string
  meta?: string
  badge?: string
  group?: string
}

export interface SearchableComboboxProps {
  value: string
  selectedLabel?: string
  options: ComboboxOption[]
  placeholder: string
  searchPlaceholder: string
  searchValue: string
  onSearchChange: (value: string) => void
  onSelect: (option: ComboboxOption | null) => void
  isLoading?: boolean
  isError?: boolean
  error?: unknown
  onRetry?: () => void
  allowClear?: boolean
  clearLabel?: string
  emptyMessage?: string
  footerHint?: string
  disabled?: boolean
}

export function SearchableCombobox({
  value,
  selectedLabel,
  options,
  placeholder,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  onSelect,
  isLoading = false,
  isError = false,
  error,
  onRetry,
  allowClear = false,
  clearLabel = 'Clear selection',
  emptyMessage = 'No matching results found.',
  footerHint,
  disabled = false,
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0)
    const onMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const displayText =
    selectedLabel ||
    options.find((opt) => opt.value === value)?.label ||
    value ||
    ''

  const groupedSections = (() => {
    const groups = new Map<string, ComboboxOption[]>()
    for (const option of options) {
      const key = option.group ?? ''
      const bucket = groups.get(key) ?? []
      bucket.push(option)
      groups.set(key, bucket)
    }
    return Array.from(groups.entries())
  })()

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            'flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
            allowClear && value ? 'pr-14' : 'pr-9',
          )}
        >
          <span className={cn('truncate', !displayText && 'text-muted-foreground')}>
            {displayText || placeholder}
          </span>
        </button>

        <div className="pointer-events-none absolute right-2.5 flex items-center gap-1">
          {allowClear && value && !disabled && (
            <button
              type="button"
              aria-label={clearLabel}
              onClick={(e) => {
                e.stopPropagation()
                onSelect(null)
              }}
              className="pointer-events-auto rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-muted-foreground transition-transform',
              open && 'rotate-180',
            )}
          />
        </div>
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          <div className="border-b border-border p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-8 pl-8 pr-7 text-xs"
              />
              {searchValue && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Searching...</span>
              </div>
            ) : isError ? (
              <div className="space-y-2 p-3 text-center">
                <p className="text-xs text-destructive">
                  {extract_message(error, 'Failed to load options.')}
                </p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>
            ) : options.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">{emptyMessage}</p>
            ) : (
              <>
                {allowClear && value && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(null)
                      setOpen(false)
                    }}
                    className="mb-1 flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <span>{clearLabel}</span>
                  </button>
                )}

                {groupedSections.map(([groupName, groupOptions]) => (
                  <div key={groupName || '__default'}>
                    {groupName && (
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {groupName}
                      </p>
                    )}
                    {groupOptions.map((opt) => {
                      const isSelected = opt.value === value
                      return (
                        <button
                          key={`${groupName}-${opt.value}`}
                          type="button"
                          onClick={() => {
                            onSelect(opt)
                            setOpen(false)
                          }}
                          className={cn(
                            'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary',
                            isSelected && 'bg-secondary/80 font-medium',
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-foreground">{opt.label}</p>
                            {opt.meta && (
                              <p className="truncate text-[11px] text-muted-foreground">
                                {opt.meta}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {opt.badge && (
                              <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                                {opt.badge}
                              </span>
                            )}
                            {isSelected && <Check className="h-3.5 w-3.5 text-accent" />}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                ))}
              </>
            )}
          </div>

          {footerHint && !isLoading && !isError && (
            <div className="border-t border-border bg-secondary/40 px-3 py-1.5 text-[11px] text-muted-foreground">
              {footerHint}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
