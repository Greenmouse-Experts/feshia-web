import axios from 'axios'

function extractMessageField(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
  }
  if (Array.isArray(value)) {
    const parts = value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
    return parts.length > 0 ? parts.join(', ') : null
  }
  return null
}

function extractFromObject(obj: Record<string, unknown>): string | null {
  const direct = extractMessageField(obj.message)
  if (direct) return direct

  if (obj.data && typeof obj.data === 'object') {
    const nested = extractMessageField((obj.data as Record<string, unknown>).message)
    if (nested) return nested
  }

  if (typeof obj.error === 'string' && obj.error.trim().length > 0) {
    return obj.error.trim()
  }

  const details = extractMessageField(obj.details)
  if (details) return details

  return null
}

/**
 * Extracts a clean, human-readable error message from Axios errors, raw API JSON
 * payloads, Error instances, or plain strings.
 */
export function extract_message(
  error: unknown,
  fallback = 'Something went wrong',
): string {
  if (typeof error === 'string') {
    const trimmed = error.trim()
    return trimmed.length > 0 ? trimmed : fallback
  }

  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    if (typeof data === 'string') {
      const trimmed = data.trim()
      if (trimmed.length > 0) return trimmed
    } else if (data && typeof data === 'object') {
      const extracted = extractFromObject(data as Record<string, unknown>)
      if (extracted) return extracted
    }

    const axiosMsg = typeof error.message === 'string' ? error.message.trim() : ''
    if (axiosMsg.length > 0) {
      return axiosMsg
    }
    return fallback
  }

  if (error instanceof Error) {
    const trimmed = error.message.trim()
    return trimmed.length > 0 ? trimmed : fallback
  }

  if (error && typeof error === 'object') {
    const extracted = extractFromObject(error as Record<string, unknown>)
    if (extracted) return extracted
  }

  return fallback
}
