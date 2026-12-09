import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, extract_message, unwrapEnvelope } from './client'
import type { BlogPost, CmsSection, EventItem, FaqItem } from './types'

export const cmsKeys = {
  all: ['cms'] as const,
  blogs: ['cms', 'blogs'] as const,
  events: ['cms', 'events'] as const,
  faqs: ['cms', 'faqs'] as const,
  sections: ['cms', 'sections'] as const,
  section: (key: string) => ['cms', 'sections', key] as const,
}

type RawCmsSection = Omit<CmsSection, 'sectionKey' | 'title' | 'content'> & {
  sectionKey: string
  title?: string | null
  content?: Record<string, unknown> | null
}

export const SECTION_TITLE_MAP: Record<string, string> = {
  home_hero: 'Home Hero Banner',
  about_us: 'About Us Page',
  contact_info: 'Official Contact Information',
  our_story: 'Our Story',
  what_we_do: 'What We Do',
  our_mission: 'Our Mission',
  our_vision: 'Our Vision',
}

export function toFrontendSectionKey(key: string): string {
  return key === 'hero' ? 'home_hero' : key
}

export function toApiSectionKey(key: string): string {
  return key === 'home_hero' ? 'hero' : key
}

function applyMediaFields(
  body: Record<string, unknown>,
  primaryKey: 'coverImage' | 'imageUrl',
  primaryValue?: string,
  images?: string[],
) {
  const trimmedPrimary = primaryValue?.trim()
  if (trimmedPrimary) {
    body[primaryKey] = trimmedPrimary
  }
  if (Array.isArray(images)) {
    body.images = images.map((url) => url.trim()).filter(Boolean)
  }
}

function normalizeCmsSection(raw: RawCmsSection): CmsSection {
  const sectionKey = toFrontendSectionKey(raw.sectionKey)
  const normalizedContent: Record<string, string> = {}
  if (raw.content && typeof raw.content === 'object') {
    for (const [k, v] of Object.entries(raw.content)) {
      normalizedContent[k] = v == null ? '' : String(v)
    }
  }
  return {
    id: raw.id,
    sectionKey,
    title: raw.title?.trim() || SECTION_TITLE_MAP[sectionKey] || sectionKey,
    content: normalizedContent,
    updatedBy: raw.updatedBy ?? 'Article Admin',
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  }
}

export function useCmsBlogs() {
  return useQuery({
    queryKey: cmsKeys.blogs,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/cms/blogs')
        return unwrapEnvelope<BlogPost[]>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load blogs'))
      }
    },
  })
}

export function useSaveCmsBlog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      title: string
      category: string
      excerpt: string
      content: string
      status: BlogPost['status']
      authorId: string
      authorName: string
      coverImage?: string
      images?: string[]
    }) => {
      try {
        const body: Record<string, unknown> = {
          title: payload.title,
          content: payload.content,
          excerpt: payload.excerpt,
          category: payload.category,
          status: payload.status,
        }
        applyMediaFields(body, 'coverImage', payload.coverImage, payload.images)
        const res = await apiClient.post('/cms/blogs', body)
        return unwrapEnvelope<BlogPost>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to publish blog'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.blogs })
      queryClient.invalidateQueries({ queryKey: ['public', 'blogs'] })
    },
  })
}

export function useModerateBlog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      blogId,
      decision,
      rejectionReason,
    }: {
      blogId: string
      decision: 'APPROVED' | 'REJECTED'
      rejectionReason?: string
    }) => {
      try {
        const res = await apiClient.patch(`/cms/blogs/${blogId}/moderate`, {
          decision,
          rejectionReason,
        })
        return unwrapEnvelope<BlogPost>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Moderation failed'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.blogs })
      queryClient.invalidateQueries({ queryKey: ['public', 'blogs'] })
    },
  })
}

export function useUpdateCmsBlog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      blogId,
      coverImage,
      images,
      ...payload
    }: {
      blogId: string
      title?: string
      category?: string
      excerpt?: string
      content?: string
      status?: BlogPost['status']
      coverImage?: string
      images?: string[]
    }) => {
      try {
        const body: Record<string, unknown> = { ...payload }
        applyMediaFields(body, 'coverImage', coverImage, images)
        const res = await apiClient.patch(`/cms/blogs/${blogId}`, body)
        return unwrapEnvelope<BlogPost>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update blog'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.blogs })
      queryClient.invalidateQueries({ queryKey: ['public', 'blogs'] })
    },
  })
}

export function useDeleteCmsBlog() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (blogId: string) => {
      try {
        const res = await apiClient.delete(`/cms/blogs/${blogId}`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to delete blog'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.blogs })
      queryClient.invalidateQueries({ queryKey: ['public', 'blogs'] })
    },
  })
}

export function useCmsEvents() {
  return useQuery({
    queryKey: cmsKeys.events,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/cms/events')
        return unwrapEnvelope<EventItem[]>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load events'))
      }
    },
  })
}

export function useCreateCmsEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (
      payload: Omit<EventItem, 'id' | 'imageUrl'> & {
        imageUrl?: string
        images?: string[]
      },
    ) => {
      try {
        const body: Record<string, unknown> = {
          title: payload.title,
          description: payload.description,
          eventDate: payload.eventDate,
          locationOrLink: payload.locationOrLink,
          isVirtual: payload.isVirtual,
          isPublished: payload.isPublished,
        }
        applyMediaFields(body, 'imageUrl', payload.imageUrl, payload.images)
        const res = await apiClient.post('/cms/events', body)
        return unwrapEnvelope<EventItem>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to create event'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.events })
      queryClient.invalidateQueries({ queryKey: ['public', 'events'] })
    },
  })
}

export function useToggleEventPublish() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      eventId,
      isPublished,
    }: {
      eventId: string
      isPublished: boolean
    }) => {
      try {
        const res = await apiClient.patch(`/cms/events/${eventId}`, { isPublished })
        return unwrapEnvelope<EventItem>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update event'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.events })
      queryClient.invalidateQueries({ queryKey: ['public', 'events'] })
    },
  })
}

export function useUpdateCmsEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      eventId,
      imageUrl,
      images,
      ...payload
    }: {
      eventId: string
      title?: string
      description?: string
      eventDate?: string
      locationOrLink?: string
      isVirtual?: boolean
      isPublished?: boolean
      imageUrl?: string
      images?: string[]
    }) => {
      try {
        const body: Record<string, unknown> = { ...payload }
        applyMediaFields(body, 'imageUrl', imageUrl, images)
        const res = await apiClient.patch(`/cms/events/${eventId}`, body)
        return unwrapEnvelope<EventItem>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update event'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.events })
      queryClient.invalidateQueries({ queryKey: ['public', 'events'] })
    },
  })
}

export function useDeleteCmsEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (eventId: string) => {
      try {
        const res = await apiClient.delete(`/cms/events/${eventId}`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to delete event'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.events })
      queryClient.invalidateQueries({ queryKey: ['public', 'events'] })
    },
  })
}

export function useCmsFaqs() {
  return useQuery({
    queryKey: cmsKeys.faqs,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/cms/faqs')
        return unwrapEnvelope<FaqItem[]>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load FAQs'))
      }
    },
  })
}

export function useCreateCmsFaq() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Omit<FaqItem, 'id' | 'sortOrder'> & { sortOrder?: number }) => {
      try {
        const res = await apiClient.post('/cms/faqs', {
          ...payload,
          sortOrder: payload.sortOrder ?? 1,
        })
        return unwrapEnvelope<FaqItem>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to create FAQ'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.faqs })
      queryClient.invalidateQueries({ queryKey: ['public', 'faqs'] })
    },
  })
}

export function useToggleFaqPublish() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      faqId,
      isPublished,
    }: {
      faqId: string
      isPublished: boolean
    }) => {
      try {
        const res = await apiClient.patch(`/cms/faqs/${faqId}`, { isPublished })
        return unwrapEnvelope<FaqItem>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update FAQ'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.faqs })
      queryClient.invalidateQueries({ queryKey: ['public', 'faqs'] })
    },
  })
}

export function useUpdateCmsFaq() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      faqId,
      ...payload
    }: {
      faqId: string
      question?: string
      answer?: string
      category?: string
      sortOrder?: number
      isPublished?: boolean
    }) => {
      try {
        const res = await apiClient.patch(`/cms/faqs/${faqId}`, payload)
        return unwrapEnvelope<FaqItem>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update FAQ'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.faqs })
      queryClient.invalidateQueries({ queryKey: ['public', 'faqs'] })
    },
  })
}

export function useDeleteCmsFaq() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (faqId: string) => {
      try {
        const res = await apiClient.delete(`/cms/faqs/${faqId}`)
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to delete FAQ'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.faqs })
      queryClient.invalidateQueries({ queryKey: ['public', 'faqs'] })
    },
  })
}

export function useReorderCmsFaqs() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (items: { id: string; sortOrder: number }[]) => {
      try {
        const res = await apiClient.patch('/cms/faqs/reorder', { items })
        return unwrapEnvelope(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to reorder FAQs'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.faqs })
      queryClient.invalidateQueries({ queryKey: ['public', 'faqs'] })
    },
  })
}

export function useCmsSections() {
  return useQuery({
    queryKey: cmsKeys.sections,
    queryFn: async (): Promise<CmsSection[]> => {
      try {
        const res = await apiClient.get('/cms/sections')
        const list = unwrapEnvelope<RawCmsSection[]>(res.data)
        return Array.isArray(list) ? list.map(normalizeCmsSection) : []
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load CMS sections'))
      }
    },
  })
}

export function useCmsSectionDetail(sectionKey: string) {
  const normalizedKey = toFrontendSectionKey(sectionKey)
  const apiKey = toApiSectionKey(sectionKey)
  return useQuery({
    queryKey: cmsKeys.section(normalizedKey),
    enabled: Boolean(sectionKey),
    queryFn: async (): Promise<CmsSection> => {
      try {
        const res = await apiClient.get(`/cms/sections/${apiKey}`)
        const raw = unwrapEnvelope<RawCmsSection>(res.data)
        return normalizeCmsSection(raw)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load CMS section'))
      }
    },
  })
}

export function useUpdateCmsSection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      sectionKey,
      content,
    }: {
      sectionKey: string
      content: Record<string, string>
      updatedBy?: string
    }) => {
      try {
        const apiKey = toApiSectionKey(sectionKey)
        const res = await apiClient.patch(`/cms/sections/${apiKey}`, { content })
        return normalizeCmsSection(unwrapEnvelope<RawCmsSection>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update CMS section'))
      }
    },
    onSuccess: (section) => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.sections })
      queryClient.invalidateQueries({ queryKey: cmsKeys.section(section.sectionKey) })
      queryClient.invalidateQueries({ queryKey: ['public', 'cms'] })
    },
  })
}

export function useUpsertCmsSection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      sectionKey,
      content,
    }: {
      sectionKey: string
      content: Record<string, string>
      updatedBy?: string
    }) => {
      try {
        const res = await apiClient.post('/cms/sections', {
          sectionKey: toApiSectionKey(sectionKey),
          content,
        })
        return normalizeCmsSection(unwrapEnvelope<RawCmsSection>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to save CMS section'))
      }
    },
    onSuccess: (section) => {
      queryClient.invalidateQueries({ queryKey: cmsKeys.sections })
      queryClient.invalidateQueries({ queryKey: cmsKeys.section(section.sectionKey) })
      queryClient.invalidateQueries({ queryKey: ['public', 'cms'] })
    },
  })
}
