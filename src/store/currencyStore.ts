import { useCallback } from 'react'
import { create } from 'zustand'
import { formatCurrency } from '@/lib/utils'

export const CURRENCY_STORAGE_KEY = 'feshia_display_currency'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const FX_API_URL = 'https://open.er-api.com/v6/latest/USD'
const IP_API_URL = 'https://ipapi.co/json/'

export type CurrencySource = 'fallback' | 'ip' | 'manual'

export interface DisplayCountryOption {
  countryName: string
  countryCode: string
  currency: string
}

export const DEFAULT_COUNTRY: DisplayCountryOption = {
  countryName: 'Nigeria',
  countryCode: 'NG',
  currency: 'NGN',
}

export const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  NGN: 1550,
  GBP: 0.79,
  EUR: 0.92,
  CAD: 1.36,
  AUD: 1.52,
  GHS: 15.5,
  KES: 129,
  ZAR: 18.2,
  INR: 84,
  CNY: 7.25,
  RUB: 92,
}

export const DISPLAY_COUNTRY_OPTIONS: DisplayCountryOption[] = [
  { countryName: 'Nigeria', countryCode: 'NG', currency: 'NGN' },
  { countryName: 'United Kingdom', countryCode: 'GB', currency: 'GBP' },
  { countryName: 'United States', countryCode: 'US', currency: 'USD' },
  { countryName: 'Canada', countryCode: 'CA', currency: 'CAD' },
  { countryName: 'Germany', countryCode: 'DE', currency: 'EUR' },
  { countryName: 'Australia', countryCode: 'AU', currency: 'AUD' },
  { countryName: 'Ghana', countryCode: 'GH', currency: 'GHS' },
  { countryName: 'Kenya', countryCode: 'KE', currency: 'KES' },
  { countryName: 'South Africa', countryCode: 'ZA', currency: 'ZAR' },
  { countryName: 'India', countryCode: 'IN', currency: 'INR' },
]

interface PersistedCurrencyState {
  countryName: string
  countryCode: string
  currency: string
  source: CurrencySource
  rates: Record<string, number>
  updatedAt: number
}

interface CurrencyStoreState extends PersistedCurrencyState {
  isLoading: boolean
  initialized: boolean
  initialize: () => Promise<void>
  setManualCountry: (country: DisplayCountryOption) => void
  resetToAuto: () => Promise<void>
}

function readPersistedState(): PersistedCurrencyState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PersistedCurrencyState>
    if (!parsed || typeof parsed !== 'object') return null

    const currency = normalizeCurrencyCode(parsed.currency)
    const countryCode = normalizeCountryCode(parsed.countryCode)
    const countryName =
      typeof parsed.countryName === 'string' && parsed.countryName.trim()
        ? parsed.countryName.trim()
        : DEFAULT_COUNTRY.countryName
    const source: CurrencySource =
      parsed.source === 'manual' || parsed.source === 'ip'
        ? parsed.source
        : 'fallback'
    const rates = sanitizeRates(parsed.rates)
    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : 0

    return {
      countryName,
      countryCode,
      currency,
      source,
      rates,
      updatedAt,
    }
  } catch {
    return null
  }
}

function writePersistedState(state: PersistedCurrencyState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors (e.g. private mode or quota exceeded)
  }
}

function normalizeCurrencyCode(code?: string | null): string {
  const cleaned = typeof code === 'string' ? code.trim().toUpperCase() : ''
  return /^[A-Z]{3}$/.test(cleaned) ? cleaned : DEFAULT_COUNTRY.currency
}

function normalizeCountryCode(code?: string | null): string {
  const cleaned = typeof code === 'string' ? code.trim().toUpperCase() : ''
  return /^[A-Z]{2}$/.test(cleaned) ? cleaned : DEFAULT_COUNTRY.countryCode
}

function sanitizeRates(rawRates: unknown): Record<string, number> {
  const merged: Record<string, number> = { ...FALLBACK_RATES }
  if (!rawRates || typeof rawRates !== 'object') return merged
  for (const [key, value] of Object.entries(rawRates as Record<string, unknown>)) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      merged[key.toUpperCase()] = value
    }
  }
  merged.USD = 1
  return merged
}

async function fetchLiveRates(): Promise<Record<string, number> | null> {
  try {
    const res = await fetch(FX_API_URL, { method: 'GET' })
    if (!res.ok) return null
    const data = (await res.json()) as {
      result?: string
      rates?: Record<string, unknown>
    }
    if (!data?.rates || typeof data.rates !== 'object') return null
    return sanitizeRates(data.rates)
  } catch {
    return null
  }
}

async function fetchIpCountry(): Promise<DisplayCountryOption | null> {
  try {
    const res = await fetch(IP_API_URL, { method: 'GET' })
    if (!res.ok) return null
    const data = (await res.json()) as {
      country_name?: unknown
      country_code?: unknown
      currency?: unknown
    }
    const rawName = typeof data.country_name === 'string' ? data.country_name.trim() : ''
    const rawCode = typeof data.country_code === 'string' ? data.country_code.trim().toUpperCase() : ''
    const rawCurrency = typeof data.currency === 'string' ? data.currency.trim().toUpperCase() : ''

    if (!rawName || !/^[A-Z]{2}$/.test(rawCode) || !/^[A-Z]{3}$/.test(rawCurrency)) {
      return null
    }
    return {
      countryName: rawName,
      countryCode: rawCode,
      currency: rawCurrency,
    }
  } catch {
    return null
  }
}

function hasUsableRate(
  currency: string,
  rates: Record<string, number>,
): boolean {
  const code = normalizeCurrencyCode(currency)
  const rate = rates[code] ?? FALLBACK_RATES[code]
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0
}

export function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>,
): number {
  const safeAmount = Number.isFinite(amount) ? amount : 0
  const from = normalizeCurrencyCode(fromCurrency)
  const to = normalizeCurrencyCode(toCurrency)
  if (from === to || safeAmount === 0) return safeAmount

  const fromRate = rates[from] ?? FALLBACK_RATES[from]
  const toRate = rates[to] ?? FALLBACK_RATES[to]
  if (
    typeof fromRate !== 'number' ||
    !Number.isFinite(fromRate) ||
    fromRate <= 0 ||
    typeof toRate !== 'number' ||
    !Number.isFinite(toRate) ||
    toRate <= 0
  ) {
    return safeAmount
  }

  return (safeAmount / fromRate) * toRate
}

export function getCountryFlag(countryCode: string): string {
  const code = typeof countryCode === 'string' ? countryCode.trim().toUpperCase() : ''
  if (!/^[A-Z]{2}$/.test(code)) return '🌍'
  const first = 0x1f1e6 + (code.charCodeAt(0) - 65)
  const second = 0x1f1e6 + (code.charCodeAt(1) - 65)
  return String.fromCodePoint(first, second)
}

function formatDisplayCurrency(amount: number, currency: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0
  const code = normalizeCurrencyCode(currency)
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(safeAmount)
  } catch {
    return `${code} ${Math.round(safeAmount).toLocaleString()}`
  }
}

let sessionInitialized = false

export const useCurrencyStore = create<CurrencyStoreState>((set, get) => ({
  ...DEFAULT_COUNTRY,
  source: 'fallback',
  rates: { ...FALLBACK_RATES },
  updatedAt: 0,
  isLoading: false,
  initialized: false,

  initialize: async () => {
    if (typeof window === 'undefined') return
    if (sessionInitialized || get().initialized) return
    sessionInitialized = true

    const cached = readPersistedState()
    const now = Date.now()
    const isStale = !cached || now - cached.updatedAt > CACHE_TTL_MS

    if (cached) {
      set({
        countryName: cached.countryName,
        countryCode: cached.countryCode,
        currency: cached.currency,
        source: cached.source,
        rates: cached.rates,
        updatedAt: cached.updatedAt,
        initialized: true,
      })
    } else {
      set({ initialized: true })
    }

    const shouldFetchRates = !cached || isStale
    const shouldFetchCountry =
      (!cached || cached.source !== 'manual') && (!cached || cached.source !== 'ip' || isStale)

    if (!shouldFetchRates && !shouldFetchCountry) return

    set({ isLoading: true })

    const [ratesResult, countryResult] = await Promise.allSettled([
      shouldFetchRates ? fetchLiveRates() : Promise.resolve(null),
      shouldFetchCountry ? fetchIpCountry() : Promise.resolve(null),
    ])

    const current = get()
    const nextRates =
      ratesResult.status === 'fulfilled' && ratesResult.value
        ? ratesResult.value
        : current.rates

    let nextCountryName = current.countryName
    let nextCountryCode = current.countryCode
    let nextCurrency = current.currency
    let nextSource = current.source

    if (
      current.source !== 'manual' &&
      countryResult.status === 'fulfilled' &&
      countryResult.value
    ) {
      nextCountryName = countryResult.value.countryName
      nextCountryCode = countryResult.value.countryCode
      nextCurrency = countryResult.value.currency
      nextSource = 'ip'
    }

    const didUpdate =
      (ratesResult.status === 'fulfilled' && Boolean(ratesResult.value)) ||
      (countryResult.status === 'fulfilled' && Boolean(countryResult.value))

    const nextUpdatedAt = didUpdate ? Date.now() : current.updatedAt

    const persisted: PersistedCurrencyState = {
      countryName: nextCountryName,
      countryCode: nextCountryCode,
      currency: nextCurrency,
      source: nextSource,
      rates: nextRates,
      updatedAt: nextUpdatedAt,
    }

    set({
      ...persisted,
      isLoading: false,
    })

    if (didUpdate) {
      writePersistedState(persisted)
    }
  },

  setManualCountry: (country) => {
    const current = get()
    const next: PersistedCurrencyState = {
      countryName: country.countryName.trim() || DEFAULT_COUNTRY.countryName,
      countryCode: normalizeCountryCode(country.countryCode),
      currency: normalizeCurrencyCode(country.currency),
      source: 'manual',
      rates: current.rates,
      updatedAt: current.updatedAt || Date.now(),
    }
    set({
      ...next,
      isLoading: false,
      initialized: true,
    })
    writePersistedState(next)
  },

  resetToAuto: async () => {
    const current = get()
    const base: PersistedCurrencyState = {
      ...DEFAULT_COUNTRY,
      source: 'fallback',
      rates: current.rates,
      updatedAt: 0,
    }
    set({
      ...base,
      isLoading: true,
      initialized: true,
    })
    writePersistedState(base)

    if (typeof window === 'undefined') {
      set({ isLoading: false })
      return
    }

    const [ratesResult, countryResult] = await Promise.allSettled([
      fetchLiveRates(),
      fetchIpCountry(),
    ])

    const latest = get()
    if (latest.source === 'manual') {
      set({ isLoading: false })
      return
    }

    const nextRates =
      ratesResult.status === 'fulfilled' && ratesResult.value
        ? ratesResult.value
        : latest.rates

    const detected =
      countryResult.status === 'fulfilled' && countryResult.value
        ? countryResult.value
        : null

    const next: PersistedCurrencyState = {
      countryName: detected?.countryName ?? DEFAULT_COUNTRY.countryName,
      countryCode: detected?.countryCode ?? DEFAULT_COUNTRY.countryCode,
      currency: detected?.currency ?? DEFAULT_COUNTRY.currency,
      source: detected ? 'ip' : 'fallback',
      rates: nextRates,
      updatedAt: Date.now(),
    }

    set({
      ...next,
      isLoading: false,
    })
    writePersistedState(next)
  },
}))

export function useDisplayCurrency() {
  const countryName = useCurrencyStore((s) => s.countryName)
  const countryCode = useCurrencyStore((s) => s.countryCode)
  const currency = useCurrencyStore((s) => s.currency)
  const source = useCurrencyStore((s) => s.source)
  const rates = useCurrencyStore((s) => s.rates)
  const isLoading = useCurrencyStore((s) => s.isLoading)
  const setManualCountry = useCurrencyStore((s) => s.setManualCountry)
  const resetToAuto = useCurrencyStore((s) => s.resetToAuto)

  const formatFee = useCallback(
    (amount: number, sourceCurrency = 'NGN'): string => {
      const from = normalizeCurrencyCode(sourceCurrency)
      const to = normalizeCurrencyCode(currency)
      if (from === to || !hasUsableRate(from, rates) || !hasUsableRate(to, rates)) {
        return formatCurrency(amount, from)
      }
      const converted = convertAmount(amount, from, to, rates)
      return formatDisplayCurrency(converted, to)
    },
    [currency, rates],
  )

  const formatFeeWithNote = useCallback(
    (
      amount: number,
      sourceCurrency = 'NGN',
    ): { primary: string; original: string | null } => {
      const from = normalizeCurrencyCode(sourceCurrency)
      const to = normalizeCurrencyCode(currency)
      const originalFormatted = formatCurrency(amount, from)

      if (from === to || !hasUsableRate(from, rates) || !hasUsableRate(to, rates)) {
        return { primary: originalFormatted, original: null }
      }

      const converted = convertAmount(amount, from, to, rates)
      return {
        primary: formatDisplayCurrency(converted, to),
        original: originalFormatted,
      }
    },
    [currency, rates],
  )

  return {
    countryName,
    countryCode,
    currency,
    source,
    rates,
    isLoading,
    formatFee,
    formatFeeWithNote,
    setManualCountry,
    resetToAuto,
  }
}
