import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  extractApiError,
  isNetworkOrServerUnavailable,
  unwrapEnvelope,
} from './client'
import { db } from './mockDb'
import type {
  BlogPost,
  CmsSection,
  EnquirySource,
  EventItem,
  FaqItem,
  StudyDestination,
  University,
} from './types'
import { generateReferenceNumber } from '@/lib/utils'

export const publicKeys = {
  destinations: ['public', 'destinations'] as const,
  destination: (slug: string) => ['public', 'destination', slug] as const,
  universities: (filters?: { search?: string; country?: string }) =>
    ['public', 'universities', filters] as const,
  university: (id: string) => ['public', 'university', id] as const,
  blogs: ['public', 'blogs'] as const,
  blog: (slug: string) => ['public', 'blog', slug] as const,
  events: ['public', 'events'] as const,
  event: (id: string) => ['public', 'event', id] as const,
  faqs: ['public', 'faqs'] as const,
  cms: (key: string) => ['public', 'cms', key] as const,
}

export function useDestinations() {
  return useQuery({
    queryKey: publicKeys.destinations,
    queryFn: async (): Promise<StudyDestination[]> => {
      try {
        const res = await apiClient.get('/public/destinations')
        const list = unwrapEnvelope<StudyDestination[]>(res.data)
        return Array.isArray(list) && list.length > 0
          ? list
          : db.destinations.filter((d) => d.isPublished)
      } catch {
        return db.destinations.filter((d) => d.isPublished)
      }
    },
  })
}

export function useDestination(slug: string) {
  return useQuery({
    queryKey: publicKeys.destination(slug),
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/public/destinations/${slug}`)
        const payload = unwrapEnvelope<
          StudyDestination | { destination: StudyDestination; universities?: University[] }
        >(res.data)
        if ('destination' in payload && payload.destination) {
          return {
            destination: payload.destination,
            universities: payload.universities ?? [],
          }
        }
        const dest = payload as StudyDestination
        const universities = db.universities.filter((u) =>
          u.country.toLowerCase().includes(dest.country.split(' (')[0].toLowerCase()),
        )
        return { destination: dest, universities }
      } catch {
        const dest = db.destinations.find((d) => d.slug === slug && d.isPublished)
        if (!dest) throw new Error('Study destination not found')
        const universities = db.universities.filter((u) =>
          u.country.toLowerCase().includes(dest.country.split(' (')[0].toLowerCase()),
        )
        return { destination: dest, universities }
      }
    },
  })
}

export function useUniversities(filters?: { search?: string; country?: string }) {
  return useQuery({
    queryKey: publicKeys.universities(filters),
    queryFn: async (): Promise<University[]> => {
      try {
        const res = await apiClient.get('/public/universities', {
          params: {
            search: filters?.search?.trim() || undefined,
            country: filters?.country && filters.country !== 'ALL' ? filters.country : undefined,
            page: 1,
            limit: 24,
          },
        })
        const list = unwrapEnvelope<University[]>(res.data)
        return Array.isArray(list) ? list : []
      } catch {
        let items = [...db.universities]
        if (filters?.country && filters.country !== 'ALL') {
          items = items.filter((u) =>
            u.country.toLowerCase().includes(filters.country!.toLowerCase()),
          )
        }
        if (filters?.search?.trim()) {
          const q = filters.search.toLowerCase()
          items = items.filter(
            (u) =>
              u.name.toLowerCase().includes(q) ||
              u.country.toLowerCase().includes(q) ||
              u.programmes.some((p) => p.courseName.toLowerCase().includes(q)),
          )
        }
        return items
      }
    },
  })
}

export function useUniversity(id: string) {
  return useQuery({
    queryKey: publicKeys.university(id),
    queryFn: async (): Promise<University> => {
      try {
        const res = await apiClient.get(`/public/universities/${id}`)
        return unwrapEnvelope<University>(res.data)
      } catch {
        const uni = db.universities.find((u) => u.id === id)
        if (!uni) throw new Error('University not found')
        return uni
      }
    },
  })
}

export function usePublicBlogs() {
  return useQuery({
    queryKey: publicKeys.blogs,
    queryFn: async (): Promise<BlogPost[]> => {
      try {
        const res = await apiClient.get('/public/blogs', { params: { page: 1, limit: 20 } })
        const list = unwrapEnvelope<BlogPost[]>(res.data)
        return Array.isArray(list) && list.length > 0
          ? list
          : db.blogs.filter((b) => b.status === 'APPROVED')
      } catch {
        return db.blogs.filter((b) => b.status === 'APPROVED')
      }
    },
  })
}

export function usePublicBlog(slug: string) {
  return useQuery({
    queryKey: publicKeys.blog(slug),
    queryFn: async (): Promise<BlogPost> => {
      try {
        const res = await apiClient.get(`/public/blogs/${slug}`)
        return unwrapEnvelope<BlogPost>(res.data)
      } catch {
        const post = db.blogs.find((b) => b.slug === slug && b.status === 'APPROVED')
        if (!post) throw new Error('Article not found')
        return post
      }
    },
  })
}

export function usePublicEvents() {
  return useQuery({
    queryKey: publicKeys.events,
    queryFn: async (): Promise<EventItem[]> => {
      try {
        const res = await apiClient.get('/public/events', {
          params: { timeframe: 'upcoming' },
        })
        const list = unwrapEnvelope<EventItem[]>(res.data)
        return Array.isArray(list) && list.length > 0
          ? list
          : db.events.filter((e) => e.isPublished)
      } catch {
        return db.events.filter((e) => e.isPublished)
      }
    },
  })
}

export function usePublicEvent(id: string) {
  return useQuery({
    queryKey: publicKeys.event(id),
    queryFn: async (): Promise<EventItem> => {
      try {
        const res = await apiClient.get(`/public/events/${id}`)
        return unwrapEnvelope<EventItem>(res.data)
      } catch {
        const evt = db.events.find((e) => e.id === id && e.isPublished)
        if (!evt) throw new Error('Event not found')
        return evt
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
        return Array.isArray(list) && list.length > 0
          ? list
          : db.faqs.filter((f) => f.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
      } catch {
        return db.faqs
          .filter((f) => f.isPublished)
          .sort((a, b) => a.sortOrder - b.sortOrder)
      }
    },
  })
}

export function useCmsSection(sectionKey: 'about_us' | 'home_hero' | 'contact_info') {
  return useQuery({
    queryKey: publicKeys.cms(sectionKey),
    queryFn: async (): Promise<CmsSection | null> => {
      try {
        const apiKey = sectionKey === 'home_hero' ? 'hero' : sectionKey
        const res = await apiClient.get(`/public/cms/${apiKey}`)
        return unwrapEnvelope<CmsSection>(res.data)
      } catch {
        return db.cmsSections.find((s) => s.sectionKey === sectionKey) ?? null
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
          source: payload.source,
          consentGiven: payload.consentGiven,
        })
        const data = unwrapEnvelope<{ referenceNumber: string; id: string }>(res.data)
        return { enquiry: data, duplicateDetected: false }
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Failed to submit enquiry'))
        }
        const duplicate = db.enquiries.find(
          (e) =>
            e.email.toLowerCase() === payload.email.toLowerCase() &&
            e.universityId === (payload.universityId ?? null) &&
            e.leadStatus !== 'Closed',
        )
        const referenceNumber = generateReferenceNumber()
        const newEnquiry = {
          id: `enq-${Date.now()}`,
          referenceNumber,
          studentUserId: null,
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone,
          countryCode: payload.countryCode,
          destinationCountry: payload.destinationCountry,
          universityId: payload.universityId ?? null,
          universityName: payload.universityName ?? null,
          programmeInterest: payload.programmeInterest,
          studyLevel: payload.studyLevel,
          intake: payload.intake ?? null,
          message: payload.message,
          source: payload.source,
          leadStatus: 'New Lead' as const,
          studentFacingStatus: 'Received — Pending Advisor Review',
          registrationStatus: 'Not Invited' as const,
          assignedRepId: null,
          assignedRepName: null,
          consentGiven: payload.consentGiven,
          createdAt: new Date().toISOString(),
        }
        db.enquiries.unshift(newEnquiry)
        return { enquiry: newEnquiry, duplicateDetected: Boolean(duplicate) }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm'] })
    },
  })
}

export interface AiDeepSearchResult {
  sessionId?: string
  summary: string
  disclaimer: string
  universities: University[]
  sources: { title: string; url: string; retrievedAt: string }[]
}

export function useAiDeepSearch() {
  return useMutation({
    mutationFn: async ({
      query,
      country,
    }: {
      query: string
      country?: string
    }): Promise<AiDeepSearchResult> => {
      try {
        const res = await apiClient.post('/ai/deep-search', {
          query,
          country: country && country !== 'ALL' ? country : undefined,
        })
        const data = unwrapEnvelope<Partial<AiDeepSearchResult>>(res.data)
        return {
          sessionId: data.sessionId,
          summary: data.summary ?? '',
          disclaimer: data.disclaimer ?? db.settings.aiDisclaimerText,
          universities: data.universities ?? [],
          sources: data.sources ?? [],
        }
      } catch {
        const q = query.toLowerCase()
        const matched = db.universities.filter((u) => {
          const matchesCountry =
            !country ||
            country === 'ALL' ||
            u.country.toLowerCase().includes(country.toLowerCase())
          const matchesText =
            u.name.toLowerCase().includes(q) ||
            u.country.toLowerCase().includes(q) ||
            (u.overview ?? '').toLowerCase().includes(q) ||
            u.programmes.some((p) => p.courseName.toLowerCase().includes(q))
          return (
            matchesCountry &&
            (matchesText ||
              q.split(' ').some((w) => w.length > 3 && u.country.toLowerCase().includes(w)))
          )
        })

        const results = matched.length > 0 ? matched : db.universities.slice(0, 3)

        return {
          summary: `Based on cached institutional records and approved educational sources for "${query}", ${results.length} matching institutions were found. Key admission requirements typically include verified academic transcripts, English proficiency (IELTS/TOEFL or eligible WAEC waivers), and early financial/visa planning. Where exact tuition or deadlines are missing from public APIs, FESHIA marks them unavailable and recommends confirming with a consultant.`,
          disclaimer: db.settings.aiDisclaimerText,
          universities: results,
          sources: results.map((u) => ({
            title: `${u.name} — Official Portal & ${u.sources[0]?.provider ?? 'Directory'}`,
            url: u.website ?? u.sources[0]?.sourceUrl ?? 'https://feshia.com',
            retrievedAt: u.sources[0]?.lastSyncedAt ?? new Date().toISOString(),
          })),
        }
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
      } catch {
        const q = message.toLowerCase()
        const matchedUni = db.universities.find(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.country.toLowerCase().includes(q) ||
            q.includes(u.country.split(' ')[0].toLowerCase()),
        )
        return {
          reply: matchedUni
            ? `Here is what our cached directory shows for ${matchedUni.name} (${matchedUni.country}): ${matchedUni.overview ?? 'Institutional overview available on the university page.'} Remember: AI guidance does not guarantee admission or visa approval.`
            : `For "${message}", FESHIA supports destinations across the UK, USA, Canada, Germany, China, and Russia. Would you like to speak directly with a FESHIA advisor for personalized eligibility and scholarship guidance?`,
          sources: matchedUni
            ? [
                {
                  label: `${matchedUni.name} (${matchedUni.sources[0]?.provider ?? 'Directory'})`,
                  url: matchedUni.website ?? 'https://feshia.com',
                },
              ]
            : undefined,
        }
      }
    },
  })
}
