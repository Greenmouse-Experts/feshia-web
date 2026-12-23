import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurrencyStore } from '@/store/currencyStore'
import { apiClient, extractPaginationMeta, extract_message, unwrapEnvelope } from './client'
import type {
  BlogPost,
  CmsSection,
  EnquirySource,
  EventItem,
  FaqItem,
  MatchedProgramme,
  PaginatedResult,
  StudyDestination,
  TargetIntake,
  University,
  UniversitySearchLevel,
} from './types'

const VALID_UNIVERSITY_SEARCH_LEVELS = new Set<UniversitySearchLevel>([
  'undergraduate',
  'postgraduate',
  'research',
  'vocational',
  'english',
])

function normalizeSearchLevel(level?: string): UniversitySearchLevel | undefined {
  if (!level) return undefined
  const candidate = level.trim().toLowerCase() as UniversitySearchLevel
  return VALID_UNIVERSITY_SEARCH_LEVELS.has(candidate) ? candidate : undefined
}

function resolveUniversityCurrency(currency?: string | null): string {
  const normalized = typeof currency === 'string' ? currency.trim().toUpperCase() : ''
  return /^[A-Z]{3}$/.test(normalized) ? normalized : 'USD'
}

export const publicKeys = {
  destinations: ['public', 'destinations'] as const,
  destination: (slug: string) => ['public', 'destination', slug] as const,
  universities: (filters?: {
    search?: string
    country?: string
    subject?: string
    level?: string
    featured?: boolean
    page?: number
    limit?: number
  }) => ['public', 'universities', filters] as const,
  university: (id: string, currency = 'USD') => ['public', 'university', id, currency] as const,
  countries: ['public', 'countries'] as const,
  intakes: ['public', 'intakes'] as const,
  blogs: (filters?: { page?: number; limit?: number; search?: string; category?: string }) =>
    ['public', 'blogs', filters] as const,
  blog: (slug: string) => ['public', 'blog', slug] as const,
  events: (filters?: { page?: number; limit?: number; search?: string; timeframe?: string }) =>
    ['public', 'events', filters] as const,
  event: (id: string) => ['public', 'event', id] as const,
  faqs: ['public', 'faqs'] as const,
  cms: (key: string) => ['public', 'cms', key] as const,
  cmsSections: (keys?: string[]) =>
    ['public', 'cms', 'sections', keys?.length ? keys : 'ALL'] as const,
}

const AI_DISCLAIMER_FALLBACK =
  'FESHIA AI responses are generated from approved educational sources for informational research only and do not guarantee university admission or visa approval.'

const DEFAULT_DESTINATION_IMAGE =
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80'

const DEFAULT_BLOG_IMAGE =
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80'

const DEFAULT_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80'

const DESTINATION_PRESENTATION_METADATA: Record<
  string,
  { tagline: string; imageUrl: string }
> = {
  'united-kingdom': {
    tagline: 'World-renowned Russell Group universities & 2-year Graduate Route',
    imageUrl:
      'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80',
  },
  'united-states': {
    tagline: 'Flexible liberal arts, STEM OPT extensions & research funding',
    imageUrl:
      'https://images.unsplash.com/photo-1485738422979-f5c462d49f74?auto=format&fit=crop&w=1200&q=80',
  },
  canada: {
    tagline: 'Co-op work-integrated learning & clear post-graduation pathways',
    imageUrl:
      'https://images.unsplash.com/photo-1517935706615-2717063c2225?auto=format&fit=crop&w=1200&q=80',
  },
  germany: {
    tagline: 'Low-to-zero tuition public universities & engineering excellence',
    imageUrl:
      'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=1200&q=80',
  },
  china: {
    tagline: 'CSC Scholarships, English-taught MBBS & cutting-edge tech hubs',
    imageUrl:
      'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=1200&q=80',
  },
  russia: {
    tagline: 'Globally recognized medical & aerospace degrees at accessible cost',
    imageUrl:
      'https://images.unsplash.com/photo-1513326738677-b964603b136d?auto=format&fit=crop&w=1200&q=80',
  },
}

function getDestinationPresentationFallback(dest: StudyDestination) {
  const bySlug = DESTINATION_PRESENTATION_METADATA[dest.slug]
  if (bySlug) return bySlug

  const countryLower = dest.country?.toLowerCase() ?? ''
  if (countryLower.includes('united kingdom') || countryLower.includes('uk')) {
    return DESTINATION_PRESENTATION_METADATA['united-kingdom']
  }
  if (countryLower.includes('united states') || countryLower.includes('usa')) {
    return DESTINATION_PRESENTATION_METADATA['united-states']
  }
  if (countryLower.includes('canada')) return DESTINATION_PRESENTATION_METADATA.canada
  if (countryLower.includes('germany')) return DESTINATION_PRESENTATION_METADATA.germany
  if (countryLower.includes('china')) return DESTINATION_PRESENTATION_METADATA.china
  if (countryLower.includes('russia')) return DESTINATION_PRESENTATION_METADATA.russia
  return undefined
}

function normalizeDestination(dest: StudyDestination): StudyDestination {
  const meta = getDestinationPresentationFallback(dest)
  return {
    ...dest,
    tagline:
      dest.tagline ??
      meta?.tagline ??
      `Explore verified university pathways in ${dest.country}`,
    imageUrl: dest.imageUrl || meta?.imageUrl || DEFAULT_DESTINATION_IMAGE,
  }
}

function normalizeUniversity(uni: University): University {
  const rawMatched =
    uni.matchedProgrammes ??
    (uni as University & { matched_programmes?: unknown }).matched_programmes
  const matchedProgrammes: MatchedProgramme[] | undefined = Array.isArray(rawMatched)
    ? rawMatched
        .map((item) => {
          const row = (item ?? {}) as Record<string, unknown>
          const courseName =
            typeof row.courseName === 'string'
              ? row.courseName
              : typeof row.course_name === 'string'
                ? row.course_name
                : ''
          return {
            id: typeof row.id === 'string' ? row.id : undefined,
            courseName,
            subjectArea:
              typeof row.subjectArea === 'string'
                ? row.subjectArea
                : typeof row.subject_area === 'string'
                  ? row.subject_area
                  : null,
            level: typeof row.level === 'string' ? row.level : null,
            duration: typeof row.duration === 'string' ? row.duration : null,
            tuition: typeof row.tuition === 'string' ? row.tuition : null,
          }
        })
        .filter((p) => Boolean(p.courseName))
    : undefined

  return {
    ...uni,
    city: uni.city ?? null,
    stateProvince: uni.stateProvince ?? null,
    address: uni.address ?? null,
    institutionType: uni.institutionType ?? null,
    website: uni.website ?? null,
    domain: uni.domain ?? null,
    overview: uni.overview ?? null,
    logoUrl: uni.logoUrl ?? null,
    coverImageUrl: uni.coverImageUrl ?? null,
    isFeatured: Boolean(uni.isFeatured),
    verificationStatus: uni.verificationStatus ?? null,
    lastVerifiedAt: uni.lastVerifiedAt ?? null,
    sources: Array.isArray(uni.sources) ? uni.sources : [],
    programmes: Array.isArray(uni.programmes) ? uni.programmes : [],
    ...(matchedProgrammes !== undefined ? { matchedProgrammes } : {}),
    admissionRequirements: Array.isArray(uni.admissionRequirements)
      ? uni.admissionRequirements
      : [],
    scholarships: Array.isArray(uni.scholarships) ? uni.scholarships : [],
    tuitionDisclaimer: uni.tuitionDisclaimer ?? null,
  }
}

function normalizeBlogPost(post: BlogPost): BlogPost {
  const images = Array.isArray(post.images) ? post.images.filter(Boolean) : []
  return {
    ...post,
    authorName:
      post.authorName ||
      (post.authorType === 'STUDENT' ? 'Student Contributor' : 'FESHIA Editorial'),
    images,
    coverImage: post.coverImage || images[0] || DEFAULT_BLOG_IMAGE,
  }
}

function normalizeEvent(evt: EventItem): EventItem {
  const images = Array.isArray(evt.images) ? evt.images.filter(Boolean) : []
  return {
    ...evt,
    images,
    imageUrl: evt.imageUrl || images[0] || DEFAULT_EVENT_IMAGE,
    isVirtual: Boolean(evt.isVirtual),
    isPublished: evt.isPublished ?? true,
  }
}

export function useDestinations() {
  return useQuery({
    queryKey: publicKeys.destinations,
    queryFn: async (): Promise<StudyDestination[]> => {
      try {
        const res = await apiClient.get('/public/destinations')
        const list = unwrapEnvelope<StudyDestination[]>(res.data)
        return Array.isArray(list) ? list.map(normalizeDestination) : []
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load study destinations'))
      }
    },
  })
}

export function useDestination(slug: string) {
  return useQuery({
    queryKey: publicKeys.destination(slug),
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/public/destinations/${encodeURIComponent(slug)}`)
        const payload = unwrapEnvelope<
          StudyDestination | { destination: StudyDestination; universities?: University[] }
        >(res.data)
        if ('destination' in payload && payload.destination) {
          return {
            destination: normalizeDestination(payload.destination),
            universities: Array.isArray(payload.universities)
              ? payload.universities.map(normalizeUniversity)
              : [],
          }
        }
        const dest = normalizeDestination(payload as StudyDestination)
        const countryKey = dest.country.split(' (')[0]
        const uniRes = await apiClient.get('/public/universities', {
          params: { country: countryKey, page: 1, limit: 24 },
        })
        const liveUnis = unwrapEnvelope<University[]>(uniRes.data)
        return {
          destination: dest,
          universities: Array.isArray(liveUnis) ? liveUnis.map(normalizeUniversity) : [],
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Study destination not found'))
      }
    },
  })
}

async function fetchUniversitiesPage(filters?: {
  search?: string
  country?: string
  subject?: string
  level?: UniversitySearchLevel | string
  featured?: boolean
  page?: number
  limit?: number
}): Promise<PaginatedResult<University>> {
  const page = filters?.page && filters.page >= 1 ? filters.page : 1
  const limit = filters?.limit && filters.limit >= 1 ? filters.limit : 24
  const subject = filters?.subject?.trim() || undefined
  const level = normalizeSearchLevel(filters?.level)
  try {
    const res = await apiClient.get('/public/universities', {
      params: {
        search: filters?.search?.trim() || undefined,
        country: filters?.country && filters.country !== 'ALL' ? filters.country : undefined,
        subject,
        level,
        featured: filters?.featured ? true : undefined,
        page,
        limit,
      },
    })
    const list = unwrapEnvelope<University[]>(res.data)
    const items = Array.isArray(list) ? list.map(normalizeUniversity) : []
    return {
      items,
      meta: extractPaginationMeta(res.data, page, limit, items.length),
    }
  } catch (err) {
    throw new Error(extract_message(err, 'Failed to load universities'))
  }
}

export function useUniversitiesPage(filters?: {
  search?: string
  country?: string
  subject?: string
  level?: UniversitySearchLevel | string
  featured?: boolean
  page?: number
  limit?: number
}) {
  return useQuery({
    queryKey: publicKeys.universities(filters),
    queryFn: () => fetchUniversitiesPage(filters),
  })
}

export function useUniversities(filters?: {
  search?: string
  country?: string
  featured?: boolean
}) {
  return useQuery({
    queryKey: publicKeys.universities({ ...filters, page: 1, limit: 24 }),
    queryFn: async (): Promise<University[]> => {
      const result = await fetchUniversitiesPage({ ...filters, page: 1, limit: 24 })
      return result.items
    },
  })
}

export function useFeaturedUniversities(limit = 20) {
  return useQuery({
    queryKey: publicKeys.universities({ featured: true, page: 1, limit }),
    queryFn: async (): Promise<University[]> => {
      const result = await fetchUniversitiesPage({ featured: true, page: 1, limit })
      return result.items
    },
  })
}

export interface DirectoryCountryOption {
  country: string
  count: number
}

export interface PublicCountriesResult {
  featuredCountries: string[]
  allDirectoryCountries: DirectoryCountryOption[]
  countries: string[]
}

function normalizeCountryNameList(
  list?: Array<string | { country?: string | null; name?: string | null }>,
): string[] {
  if (!Array.isArray(list)) return []
  return list
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object') return (item.country ?? item.name ?? '').trim()
      return ''
    })
    .filter(Boolean)
}

export async function fetchPublicCountriesDirectory(): Promise<PublicCountriesResult> {
  try {
    const res = await apiClient.get('/public/countries')
    const raw = unwrapEnvelope<
      | Array<string | { country?: string | null; name?: string | null; count?: number }>
      | {
          countries?: Array<
            string | { country?: string | null; name?: string | null; count?: number }
          >
          allDirectoryCountries?: Array<{ country?: string | null; name?: string | null; count?: number }>
        }
    >(res.data)

    const featuredCountries = Array.from(
      new Set(
        Array.isArray(raw)
          ? normalizeCountryNameList(raw)
          : normalizeCountryNameList(raw?.countries),
      ),
    )

    const rawAll =
      !Array.isArray(raw) && Array.isArray(raw?.allDirectoryCountries)
        ? raw.allDirectoryCountries
        : []

    const directoryMap = new Map<string, number>()
    rawAll.forEach((item) => {
      const name = (item.country ?? item.name ?? '').trim()
      if (!name) return
      directoryMap.set(name, typeof item.count === 'number' ? item.count : 0)
    })

    const allDirectoryCountries: DirectoryCountryOption[] = Array.from(directoryMap.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => a.country.localeCompare(b.country))

    const merged = Array.from(
      new Set([
        ...featuredCountries,
        ...allDirectoryCountries.map((item) => item.country),
      ]),
    )

    return {
      featuredCountries,
      allDirectoryCountries,
      countries: merged,
    }
  } catch (err) {
    throw new Error(extract_message(err, 'Failed to load countries'))
  }
}

export function usePublicCountriesDirectory() {
  return useQuery({
    queryKey: publicKeys.countries,
    queryFn: fetchPublicCountriesDirectory,
  })
}

export function usePublicCountries() {
  return useQuery({
    queryKey: [...publicKeys.countries, 'names'] as const,
    queryFn: async (): Promise<string[]> => {
      const res = await fetchPublicCountriesDirectory()
      return res.countries
    },
  })
}

export function extractTargetIntakes(payload: unknown): TargetIntake[] {
  const raw = unwrapEnvelope<
    TargetIntake[] | { items?: TargetIntake[]; intakes?: TargetIntake[] }
  >(payload)
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.intakes)
      ? raw.intakes
      : Array.isArray(raw?.items)
        ? raw.items
        : []
  return [...list].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.label.localeCompare(b.label),
  )
}

export function usePublicIntakes() {
  return useQuery({
    queryKey: publicKeys.intakes,
    queryFn: async (): Promise<TargetIntake[]> => {
      try {
        const res = await apiClient.get('/public/intakes')
        return extractTargetIntakes(res.data).filter(
          (item) => item.isActive !== false && item.isExpired !== true,
        )
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load study intakes'))
      }
    },
  })
}

export function useUniversity(id: string) {
  const storeCurrency = useCurrencyStore((s) => s.currency)
  const currency = resolveUniversityCurrency(storeCurrency)

  return useQuery({
    queryKey: publicKeys.university(id, currency),
    queryFn: async (): Promise<University> => {
      try {
        const res = await apiClient.get(`/public/universities/${encodeURIComponent(id)}`, {
          params: { currency },
        })
        return normalizeUniversity(unwrapEnvelope<University>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'University not found'))
      }
    },
  })
}

async function fetchPublicBlogsPage(filters?: {
  page?: number
  limit?: number
  search?: string
  category?: string
}): Promise<PaginatedResult<BlogPost>> {
  const page = filters?.page && filters.page >= 1 ? filters.page : 1
  const limit = filters?.limit && filters.limit >= 1 ? filters.limit : 12
  try {
    const res = await apiClient.get('/public/blogs', {
      params: {
        page,
        limit,
        search: filters?.search?.trim() || undefined,
        category: filters?.category && filters.category !== 'ALL' ? filters.category : undefined,
      },
    })
    const list = unwrapEnvelope<BlogPost[]>(res.data)
    const items = Array.isArray(list) ? list.map(normalizeBlogPost) : []
    return {
      items,
      meta: extractPaginationMeta(res.data, page, limit, items.length),
    }
  } catch (err) {
    throw new Error(extract_message(err, 'Failed to load articles'))
  }
}

export function usePublicBlogsPage(filters?: {
  page?: number
  limit?: number
  search?: string
  category?: string
}) {
  return useQuery({
    queryKey: publicKeys.blogs(filters),
    queryFn: () => fetchPublicBlogsPage(filters),
  })
}

export function usePublicBlogs() {
  return useQuery({
    queryKey: publicKeys.blogs({ page: 1, limit: 20 }),
    queryFn: async (): Promise<BlogPost[]> => {
      const result = await fetchPublicBlogsPage({ page: 1, limit: 20 })
      return result.items
    },
  })
}

export function usePublicBlog(slug: string) {
  return useQuery({
    queryKey: publicKeys.blog(slug),
    queryFn: async (): Promise<BlogPost> => {
      try {
        const res = await apiClient.get(`/public/blogs/${encodeURIComponent(slug)}`)
        return normalizeBlogPost(unwrapEnvelope<BlogPost>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Article not found'))
      }
    },
  })
}

async function fetchPublicEventsPage(filters?: {
  page?: number
  limit?: number
  search?: string
  timeframe?: 'upcoming' | 'past' | 'all'
}): Promise<PaginatedResult<EventItem>> {
  const page = filters?.page && filters.page >= 1 ? filters.page : 1
  const limit = filters?.limit && filters.limit >= 1 ? filters.limit : 12
  const timeframe = filters?.timeframe ?? 'upcoming'
  try {
    const res = await apiClient.get('/public/events', {
      params: {
        timeframe,
        page,
        limit,
        search: filters?.search?.trim() || undefined,
      },
    })
    const list = unwrapEnvelope<EventItem[]>(res.data)
    const items = Array.isArray(list) ? list.map(normalizeEvent) : []
    return {
      items,
      meta: extractPaginationMeta(res.data, page, limit, items.length),
    }
  } catch (err) {
    throw new Error(extract_message(err, 'Failed to load events'))
  }
}

export function usePublicEventsPage(filters?: {
  page?: number
  limit?: number
  search?: string
  timeframe?: 'upcoming' | 'past' | 'all'
}) {
  return useQuery({
    queryKey: publicKeys.events(filters),
    queryFn: () => fetchPublicEventsPage(filters),
  })
}

export function usePublicEvents() {
  return useQuery({
    queryKey: publicKeys.events({ timeframe: 'upcoming', page: 1, limit: 12 }),
    queryFn: async (): Promise<EventItem[]> => {
      const result = await fetchPublicEventsPage({ timeframe: 'upcoming', page: 1, limit: 12 })
      return result.items
    },
  })
}

export function usePublicEvent(id: string) {
  return useQuery({
    queryKey: publicKeys.event(id),
    queryFn: async (): Promise<EventItem> => {
      try {
        const res = await apiClient.get(`/public/events/${encodeURIComponent(id)}`)
        return normalizeEvent(unwrapEnvelope<EventItem>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Event not found'))
      }
    },
  })
}

export function usePublicFaqs() {
  return useQuery({
    queryKey: publicKeys.faqs,
    queryFn: async (): Promise<FaqItem[]> => {
      try {
        const res = await apiClient.get('/public/faqs')
        const list = unwrapEnvelope<FaqItem[]>(res.data)
        return Array.isArray(list) ? list : []
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load FAQs'))
      }
    },
  })
}

const CMS_SECTION_TITLES: Record<string, string> = {
  home_hero: 'Home Hero Banner',
  about_us: 'About Us Page',
  contact_info: 'Official Contact Information',
  our_story: 'Our Story',
  what_we_do: 'What We Do',
  our_mission: 'Our Mission',
  our_vision: 'Our Vision',
}

type RawCmsSection = {
  id?: string
  sectionKey?: string
  title?: string | null
  content?: Record<string, unknown> | null
  updatedBy?: string
  updatedAt?: string
}

function normalizeCmsContent(rawContent: unknown): Record<string, string> {
  const normalizedContent: Record<string, string> = {}
  if (rawContent && typeof rawContent === 'object' && !Array.isArray(rawContent)) {
    for (const [k, v] of Object.entries(rawContent as Record<string, unknown>)) {
      normalizedContent[k] = v == null ? '' : String(v)
    }
  }
  return normalizedContent
}

function normalizeCmsSection(raw: RawCmsSection, fallbackKey?: string): CmsSection {
  const rawKey = raw.sectionKey ?? fallbackKey ?? ''
  const normalizedKey = rawKey === 'hero' ? 'home_hero' : rawKey
  return {
    id: raw.id ?? normalizedKey,
    sectionKey: normalizedKey,
    title: raw.title?.trim() || CMS_SECTION_TITLES[normalizedKey] || normalizedKey,
    content: normalizeCmsContent(raw.content),
    updatedBy: raw.updatedBy ?? 'Article Admin',
    updatedAt: raw.updatedAt ?? '',
  }
}

export function usePublicCmsSections(keys?: string[]) {
  return useQuery({
    queryKey: publicKeys.cmsSections(keys),
    queryFn: async (): Promise<CmsSection[]> => {
      try {
        const res = await apiClient.get('/public/cms', {
          params: keys?.length ? { keys: keys.join(',') } : undefined,
        })
        const raw = unwrapEnvelope<
          | RawCmsSection[]
          | { sections?: RawCmsSection[] }
          | Record<string, RawCmsSection | Record<string, unknown> | string | null | undefined>
        >(res.data)

        if (Array.isArray(raw)) {
          return raw.filter(Boolean).map((item) => normalizeCmsSection(item))
        }

        if (raw && typeof raw === 'object') {
          if ('sections' in raw && Array.isArray(raw.sections)) {
            return raw.sections.filter(Boolean).map((item) => normalizeCmsSection(item))
          }

          const sections: CmsSection[] = []
          for (const [key, value] of Object.entries(raw)) {
            if (value == null) continue
            if (typeof value === 'string') {
              sections.push(
                normalizeCmsSection({ sectionKey: key, content: { body: value } }, key),
              )
            } else if (typeof value === 'object' && !Array.isArray(value)) {
              const obj = value as Record<string, unknown>
              if ('content' in obj) {
                sections.push(normalizeCmsSection(obj as RawCmsSection, key))
              } else {
                sections.push(
                  normalizeCmsSection(
                    {
                      sectionKey: key,
                      title: typeof obj.title === 'string' ? obj.title : undefined,
                      content: obj,
                    },
                    key,
                  ),
                )
              }
            }
          }
          return sections
        }

        return []
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load page content'))
      }
    },
  })
}

export function useCmsSection(sectionKey: string, options?: { enabled?: boolean }) {
  const apiKey = sectionKey === 'home_hero' ? 'hero' : sectionKey
  return useQuery({
    queryKey: publicKeys.cms(apiKey),
    enabled: (options?.enabled ?? true) && Boolean(sectionKey),
    queryFn: async (): Promise<CmsSection> => {
      try {
        const res = await apiClient.get(`/public/cms/${encodeURIComponent(apiKey)}`)
        const raw = unwrapEnvelope<RawCmsSection>(res.data)
        return normalizeCmsSection(raw, apiKey)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load page content'))
      }
    },
  })
}

export interface CreateEnquiryPayload {
  fullName: string
  email: string
  phone: string
  countryCode: string
  destinationCountry: string
  universityId?: string | null
  universityName?: string | null
  programmeInterest: string
  studyLevel: string
  intake?: string | null
  message: string
  source: EnquirySource
  consentGiven: boolean
}

function toApiEnquirySource(source: EnquirySource): string {
  switch (source) {
    case 'UNIVERSITY_KNOW_MORE':
      return 'UNIVERSITY_PAGE'
    case 'TALK_TO_CONSULTANT':
    case 'CONTACT_US':
      return 'WEBSITE'
    case 'DESTINATION_PAGE':
    case 'AI_SEARCH':
    case 'AI_CHATBOT':
      return source
  }
}

export function useSubmitEnquiry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateEnquiryPayload) => {
      try {
        const res = await apiClient.post('/public/enquiries', {
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone,
          countryCode: payload.countryCode,
          destinationCountry: payload.destinationCountry,
          universityId: payload.universityId ?? undefined,
          programmeInterest: payload.programmeInterest,
          studyLevel: payload.studyLevel,
          intake: payload.intake ?? undefined,
          message: payload.message,
          source: toApiEnquirySource(payload.source),
          consentGiven: payload.consentGiven,
        })
        const data = unwrapEnvelope<{ referenceNumber: string; id: string }>(res.data)
        return { enquiry: data, duplicateDetected: false }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to submit enquiry'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm'] })
      queryClient.invalidateQueries({ queryKey: ['student'] })
    },
  })
}

export interface AiDeepSearchCta {
  label?: string
  text?: string
  url?: string
  action?: string
}

export interface AiDeepSearchResult {
  sessionId?: string
  searchMode?: string
  summary: string
  disclaimer: string
  cta?: AiDeepSearchCta | string | null
  universities: University[]
  destinations: StudyDestination[]
  programmes: { id: string; courseName: string; level?: string; tuition?: string | null; universityId?: string }[]
  sources: { title: string; url: string; retrievedAt: string }[]
}

export function useAiDeepSearch() {
  return useMutation({
    mutationFn: async ({
      query,
      country,
      sessionId,
    }: {
      query: string
      country?: string
      sessionId?: string
    }): Promise<AiDeepSearchResult> => {
      const normalizedCountry = country && country !== 'ALL' ? country : undefined
      try {
        const res = await apiClient.post('/ai/deep-search', {
          query: query.trim(),
          country: normalizedCountry,
          sessionId: sessionId || undefined,
        })
        const data = unwrapEnvelope<{
          sessionId?: string
          searchMode?: string
          answer?: string
          summary?: string
          disclaimer?: string
          cta?: AiDeepSearchCta | string | null
          matches?: {
            destinations?: StudyDestination[]
            universities?: University[]
            programmes?: {
              id: string
              courseName: string
              level?: string
              tuition?: string | null
              universityId?: string
            }[]
          }
          universities?: University[]
          sources?: {
            title?: string
            url?: string
            retrievedAt?: string
            lastSyncedAt?: string
          }[]
        }>(res.data)
        const rawUniversities = Array.isArray(data.matches?.universities)
          ? data.matches.universities
          : Array.isArray(data.universities)
            ? data.universities
            : []
        const rawDestinations = Array.isArray(data.matches?.destinations)
          ? data.matches.destinations
          : []
        const rawProgrammes = Array.isArray(data.matches?.programmes)
          ? data.matches.programmes
          : []
        const rawSources = Array.isArray(data.sources) ? data.sources : []

        return {
          sessionId: data.sessionId,
          searchMode: data.searchMode,
          summary: data.answer ?? data.summary ?? '',
          disclaimer: data.disclaimer ?? AI_DISCLAIMER_FALLBACK,
          cta: data.cta ?? null,
          universities: rawUniversities.map(normalizeUniversity),
          destinations: rawDestinations.map(normalizeDestination),
          programmes: rawProgrammes,
          sources: rawSources.map((s) => ({
            title: s.title ?? s.url ?? 'FESHIA Source',
            url: s.url ?? '/destinations',
            retrievedAt: s.retrievedAt ?? s.lastSyncedAt ?? new Date().toISOString(),
          })),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'AI deep search failed'))
      }
    },
  })
}

export function useAiChat() {
  return useMutation({
    mutationFn: async ({
      message,
      sessionId,
    }: {
      message: string
      sessionId?: string
    }): Promise<{
      reply: string
      sessionId?: string
      sources?: { label: string; url: string }[]
    }> => {
      try {
        const res = await apiClient.post('/ai/chat', { message, sessionId })
        const data = unwrapEnvelope<{
          reply?: string
          response?: string
          sessionId?: string
          sources?: { title?: string; label?: string; url: string }[]
        }>(res.data)
        return {
          reply: data.reply ?? data.response ?? '',
          sessionId: data.sessionId,
          sources: data.sources?.map((s) => ({
            label: s.label ?? s.title ?? s.url,
            url: s.url,
          })),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'AI assistant is currently unavailable'))
      }
    },
  })
}
