import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, extract_message, unwrapEnvelope } from './client'
import type {
  Appointment,
  BlogPost,
  Enquiry,
  LeadActivity,
  NotificationItem,
  StudentProfile,
  User,
} from './types'

export const studentKeys = {
  dashboard: (userId: string) => ['student', 'dashboard', userId] as const,
  profile: (userId: string) => ['student', 'profile', userId] as const,
  enquiries: (userId: string) => ['student', 'enquiries', userId] as const,
  enquiry: (userId: string, id: string) => ['student', 'enquiry', userId, id] as const,
  appointments: (userId: string) => ['student', 'appointments', userId] as const,
  slots: (date?: string) => ['student', 'appointment-slots', date ?? 'default'] as const,
  blogs: (userId: string) => ['student', 'blogs', userId] as const,
}

export function useStudentDashboard(userId: string) {
  return useQuery({
    queryKey: studentKeys.dashboard(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/dashboard')
        return unwrapEnvelope<{
          enquiries: Enquiry[]
          appointments: Appointment[]
          blogs: BlogPost[]
          notifications: NotificationItem[]
        }>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load student dashboard'))
      }
    },
  })
}

export function useStudentProfile(userId: string) {
  return useQuery({
    queryKey: studentKeys.profile(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/profile')
        return unwrapEnvelope<{ user?: User; profile?: StudentProfile }>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load student profile'))
      }
    },
  })
}

export function useUpdateStudentProfile(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (
      payload: Partial<
        Pick<StudentProfile, 'educationLevel' | 'studyInterest' | 'preferredDestinations'>
      > & {
        name?: string
        phone?: string
      },
    ) => {
      try {
        const res = await apiClient.patch('/student/profile', payload)
        return unwrapEnvelope<{ user?: User; profile?: StudentProfile }>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update student profile'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.profile(userId) })
      queryClient.invalidateQueries({ queryKey: studentKeys.dashboard(userId) })
    },
  })
}

export function useStudentEnquiries(userId: string) {
  return useQuery({
    queryKey: studentKeys.enquiries(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/enquiries')
        return unwrapEnvelope<Enquiry[]>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load enquiries'))
      }
    },
  })
}

export function useStudentEnquiryDetail(userId: string, enquiryId: string) {
  return useQuery({
    queryKey: studentKeys.enquiry(userId, enquiryId),
    enabled: Boolean(userId && enquiryId),
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/student/enquiries/${enquiryId}`)
        return unwrapEnvelope<{ enquiry: Enquiry; activities: LeadActivity[] }>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load enquiry details'))
      }
    },
  })
}

export function usePostStudentFollowUp(userId: string, enquiryId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (message: string) => {
      try {
        const res = await apiClient.post(`/student/enquiries/${enquiryId}/follow-ups`, {
          message,
        })
        return unwrapEnvelope<LeadActivity>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to send follow-up'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.enquiry(userId, enquiryId) })
    },
  })
}

export function useAppointmentSlots(date?: string) {
  const targetDate =
    date || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return useQuery({
    queryKey: studentKeys.slots(targetDate),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/appointments/slots', {
          params: { date: targetDate },
        })
        const raw = unwrapEnvelope<
          Array<string | { iso?: string; startTime?: string; scheduledAt?: string; available?: boolean }>
        >(res.data)
        if (!Array.isArray(raw)) return []
        return raw
          .map((item) =>
            typeof item === 'string'
              ? { iso: item, available: true }
              : {
                  iso: item.iso ?? item.scheduledAt ?? item.startTime ?? '',
                  available: item.available ?? true,
                },
          )
          .filter((slot) => Boolean(slot.iso))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load appointment slots'))
      }
    },
  })
}

export function useStudentAppointments(userId: string) {
  return useQuery({
    queryKey: studentKeys.appointments(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/appointments')
        return unwrapEnvelope<Appointment[]>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load appointments'))
      }
    },
  })
}

export function useBookAppointment(userId: string, _studentName?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      scheduledAt: string
      type: Appointment['type']
      notes: string
    }) => {
      try {
        const res = await apiClient.post('/student/appointments', payload)
        return unwrapEnvelope<Appointment>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to book appointment'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.appointments(userId) })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
      queryClient.invalidateQueries({ queryKey: studentKeys.dashboard(userId) })
    },
  })
}

export function useCancelAppointment(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (appointmentId: string) => {
      try {
        const res = await apiClient.patch(`/student/appointments/${appointmentId}/cancel`)
        return unwrapEnvelope<Appointment>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to cancel appointment'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.appointments(userId) })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
    },
  })
}

export function useStudentBlogs(userId: string) {
  return useQuery({
    queryKey: studentKeys.blogs(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/blogs')
        return unwrapEnvelope<BlogPost[]>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load blogs'))
      }
    },
  })
}

export function useCreateStudentBlog(userId: string, _authorName?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      title: string
      category: string
      excerpt: string
      content: string
      submitForReview?: boolean
    }) => {
      try {
        const res = await apiClient.post('/student/blogs', {
          title: payload.title,
          content: payload.content,
          excerpt: payload.excerpt,
          category: payload.category,
        })
        return unwrapEnvelope<BlogPost>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to submit blog'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.blogs(userId) })
      queryClient.invalidateQueries({ queryKey: ['cms', 'blogs'] })
    },
  })
}

export function useUpdateStudentBlog(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      blogId,
      ...payload
    }: {
      blogId: string
      title?: string
      category?: string
      excerpt?: string
      content?: string
      coverImage?: string
    }) => {
      try {
        const res = await apiClient.patch(`/student/blogs/${blogId}`, payload)
        return unwrapEnvelope<BlogPost>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update student blog'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.blogs(userId) })
      queryClient.invalidateQueries({ queryKey: ['cms', 'blogs'] })
    },
  })
}
