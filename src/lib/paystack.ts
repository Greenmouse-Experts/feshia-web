import { apiClient } from '@/api/client'

const PAID_STATUSES = new Set(['PAID', 'SUCCESS', 'SUCCEEDED', 'COMPLETED', 'VERIFIED'])

export function isPaymentPaid(status?: string | null): boolean {
  return Boolean(status && PAID_STATUSES.has(String(status).trim().toUpperCase()))
}

export async function downloadPaymentReceipt(endpoint: string, fileId: string) {
  const res = await apiClient.get(endpoint, {
    responseType: 'blob',
  })
  const contentType = String(res.headers?.['content-type'] ?? '')
  const ext = contentType.includes('html') ? 'html' : 'pdf'
  const blob = new Blob([res.data], { type: contentType || 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `feshia-receipt-${fileId}.${ext}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

interface PaystackResumeCallbacks {
  onSuccess?: (transaction: { reference?: string; trxref?: string; status?: string }) => void
  onCancel?: () => void
  onError?: (error: { message?: string }) => void
}

interface PaystackPopInstance {
  resumeTransaction: (accessCode: string, callbacks?: PaystackResumeCallbacks) => void
}

declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopInstance
  }
}

let paystackScriptPromise: Promise<void> | null = null

function loadPaystackInlineScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Paystack checkout requires a browser environment'))
  }
  if (window.PaystackPop) return Promise.resolve()
  if (paystackScriptPromise) return paystackScriptPromise

  paystackScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://js.paystack.co/v2/inline.js"]',
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => {
          paystackScriptPromise = null
          reject(new Error('Failed to load Paystack checkout script'))
        },
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.src = 'https://js.paystack.co/v2/inline.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      paystackScriptPromise = null
      reject(new Error('Failed to load Paystack checkout script'))
    }
    document.body.appendChild(script)
  })

  return paystackScriptPromise
}

export async function launchPaystackCheckout(options: {
  accessCode?: string | null
  authorizationUrl?: string | null
  fallbackReference?: string
  onSuccess: (reference: string) => void
  onCancel?: () => void
  onError?: (message: string) => void
}): Promise<'inline' | 'redirect'> {
  const { accessCode, authorizationUrl, fallbackReference, onSuccess, onCancel, onError } = options

  if (accessCode) {
    try {
      await loadPaystackInlineScript()
      if (window.PaystackPop) {
        const popup = new window.PaystackPop()
        popup.resumeTransaction(accessCode, {
          onSuccess: (trx) => {
            const ref = trx?.reference || trx?.trxref || fallbackReference || ''
            onSuccess(ref)
          },
          onCancel: () => {
            onCancel?.()
          },
          onError: (err) => {
            onError?.(err?.message || 'Paystack checkout encountered an error')
          },
        })
        return 'inline'
      }
    } catch {
      // Fall back to authorizationUrl redirect if inline script cannot load
    }
  }

  if (authorizationUrl) {
    window.location.assign(authorizationUrl)
    return 'redirect'
  }

  throw new Error('Payment checkout details were not returned by the server')
}
