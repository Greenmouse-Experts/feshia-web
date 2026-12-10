import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'Unavailable'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return 'Unavailable'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

/**
 * Formats appointment timestamps consistently in UTC so rep availability slots
 * and student bookings display identical wall-clock times across timezones.
 */
export function formatAppointmentDateTime(dateStr?: string | null): string {
  if (!dateStr) return 'Unavailable'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return `${new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  }).format(date)} UTC`
}

export function toUtcDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`
}

export function fromUtcDatetimeLocalValue(localValue: string): string | null {
  const trimmed = localValue.trim()
  if (!trimmed) return null
  const normalized =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)
      ? `${trimmed}:00.000Z`
      : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)
        ? `${trimmed}.000Z`
        : trimmed
  const parsed = new Date(normalized)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toISOString()
}

export function generateReferenceNumber(): string {
  const num = Math.floor(1000 + Math.random() * 9000)
  return `FSH-2026-${num}`
}

/**
 * Returns a safe external http(s) URL when the string looks like a web link, or null otherwise.
 */
export function toExternalUrl(value?: string | null): string | null {
  const trimmed = value?.trim()
  if (!trimmed || /\s/.test(trimmed) || trimmed.includes('@')) return null

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)
      ? `https://${trimmed}`
      : null

  if (!candidate) return null
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function formatUniversityLocation(
  uni: {
    city?: string | null
    stateProvince?: string | null
    country?: string | null
  },
  options?: { includeCountry?: boolean; fallback?: string },
): string {
  const parts = [
    uni.city?.trim(),
    uni.stateProvince?.trim(),
    options?.includeCountry === false ? null : uni.country?.trim(),
  ].filter((part): part is string => Boolean(part))
  const unique = Array.from(new Set(parts))
  return unique.length > 0 ? unique.join(', ') : (options?.fallback ?? 'Location unavailable')
}

export function formatCurrency(amount: number, currency = 'NGN'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      maximumFractionDigits: 0,
    }).format(safeAmount)
  } catch {
    return `${currency || 'NGN'} ${safeAmount.toLocaleString()}`
  }
}
