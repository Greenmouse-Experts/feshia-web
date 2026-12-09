import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { extract_message } from '@/lib/extractMessage'
import type { PaginationMeta } from './types'

export { extract_message }

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://feshia-api.onrender.com/api/v1'

const ACCESS_TOKEN_KEY = 'feshia_access_token'
const REFRESH_TOKEN_KEY = 'feshia_refresh_token'
const USER_STORAGE_KEY = 'feshia_current_user'

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setAuthTokens(accessToken: string, refreshToken?: string | null) {
  if (typeof window === 'undefined') return
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }
}

export function clearAuthStorage() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
  window.dispatchEvent(new CustomEvent('feshia:auth-cleared'))
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20_000,
})

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken()
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (err: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined
    const status = error.response?.status
    const requestUrl = originalRequest?.url ?? ''

    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/refresh') ||
      requestUrl.includes('/auth/register-invited')

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      const refreshToken = getRefreshToken()
      if (!refreshToken) {
        clearAuthStorage()
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return apiClient(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        })
        const payload = res.data?.data ?? res.data
        const newAccessToken: string | undefined = payload?.accessToken
        const newRefreshToken: string | undefined = payload?.refreshToken

        if (!newAccessToken) {
          throw new Error('Missing accessToken in refresh response')
        }

        setAuthTokens(newAccessToken, newRefreshToken)
        if (payload?.user && typeof window !== 'undefined') {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(payload.user))
        }
        processQueue(null, newAccessToken)

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return apiClient(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        clearAuthStorage()
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

export function unwrapEnvelope<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === 'object' &&
    'data' in payload &&
    (payload as { data: unknown }).data !== undefined
  ) {
    return (payload as { data: T }).data
  }
  return payload as T
}

export function extractPaginationMeta(
  payload: unknown,
  fallbackPage: number,
  fallbackLimit: number,
  fallbackItemCount: number,
): PaginationMeta {
  const rawMeta =
    payload && typeof payload === 'object' && 'meta' in payload
      ? ((payload as { meta?: Partial<PaginationMeta> }).meta ?? undefined)
      : undefined
  const total =
    typeof rawMeta?.total === 'number' && Number.isFinite(rawMeta.total)
      ? rawMeta.total
      : fallbackItemCount
  const page =
    typeof rawMeta?.page === 'number' && rawMeta.page >= 1 ? rawMeta.page : fallbackPage
  const limit =
    typeof rawMeta?.limit === 'number' && rawMeta.limit >= 1 ? rawMeta.limit : fallbackLimit
  const totalPages =
    typeof rawMeta?.totalPages === 'number' && rawMeta.totalPages >= 1
      ? rawMeta.totalPages
      : Math.max(1, Math.ceil(total / Math.max(1, limit)))
  return { total, page, limit, totalPages }
}

export function extractApiError(err: unknown, fallback = 'Request failed'): string {
  return extract_message(err, fallback)
}

export function isNetworkOrServerUnavailable(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false
  return !err.response || err.response.status >= 500 || err.response.status === 404
}
