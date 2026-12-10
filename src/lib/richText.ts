const HTML_TAG_RE = /<\/?[a-z][\s\S]*>/i

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'h1',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'code',
  'pre',
  'hr',
])

const VOID_TAGS = new Set(['br', 'hr'])

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true
  try {
    const parsed = new URL(trimmed, 'https://feshia.local')
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    )
  } catch {
    return false
  }
}

function sanitizeAttributeHref(attrs: string): string | null {
  const match = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)
  const href = match ? (match[1] ?? match[2] ?? match[3] ?? '').trim() : ''
  if (!href || !isSafeHref(href)) return null
  return href
}

/**
 * Sanitizes rich-text HTML consistently in both SSR and browser contexts.
 */
export function sanitizeRichTextHtml(html?: string | null): string {
  if (!html) return ''

  let cleaned = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|svg|math|form|textarea|input|button)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|math|form|textarea|input|button)\b[^>]*\/?>/gi, '')

  cleaned = cleaned.replace(/<(\/?)([a-z0-9-]+)([^>]*)>/gi, (_full, slash: string, rawTag: string, attrs: string) => {
    const tag = rawTag.toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) {
      return ''
    }
    if (slash) {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`
    }
    if (tag === 'a') {
      const href = sanitizeAttributeHref(attrs)
      if (!href) return '<a>'
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">`
    }
    if (VOID_TAGS.has(tag)) {
      return `<${tag} />`
    }
    return `<${tag}>`
  })

  return cleaned.trim()
}

/**
 * Normalizes legacy plain text or rich-text HTML into safe HTML for editing and rendering.
 */
export function toRichTextHtml(raw?: string | null): string {
  const trimmed = raw?.trim() ?? ''
  if (!trimmed) return ''
  if (!HTML_TAG_RE.test(trimmed)) {
    return trimmed
      .split(/\n{2,}/)
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
      .join('')
  }
  return sanitizeRichTextHtml(trimmed)
}

/**
 * Extracts readable plain text from rich-text HTML for previews and validation.
 */
export function stripRichText(raw?: string | null): string {
  if (!raw) return ''
  return raw
    .replace(/<(br|hr)\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|blockquote|pre)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export function isRichTextEmpty(raw?: string | null): boolean {
  return stripRichText(raw).length === 0
}
