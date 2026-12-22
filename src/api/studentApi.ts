import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, extract_message, unwrapEnvelope } from './client'
import { normalizeApplicationStatusLabel } from './applicationsApi'
import { downloadPaymentReceipt } from '@/lib/paystack'
import type {
  ActivityAttachment,
  Appointment,
  BlogPost,
  Enquiry,
  LeadActivity,
  NotificationItem,
  PaymentConfig,
  StudentPayment,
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
  payments: (userId: string) => ['student', 'payments', userId] as const,
  paymentConfig: ['payments', 'config'] as const,
}

const STUDENT_STATUS_LABELS: Record<string, string> = {
  NEW: 'Received — Pending Advisor Review',
  CONTACTED: 'Advisor Contacted',
  FOLLOW_UP: 'Follow-up Active',
  QUALIFIED: 'Qualified for Application Support',
  TRANSFERRED: 'In Application Review',
  UNQUALIFIED: 'Not Proceeding',
  CLOSED: 'Closed',
}

type RawStudentActivity = Partial<LeadActivity> & {
  admin?: { name?: string | null } | null
}

type RawStudentApplicationProgress = {
  processingStatus?: string | null
  status?: string | null
  updatedAt?: string | null
  ownerAdminName?: string | null
  ownerAdmin?: { name?: string | null } | null
  studentVisibleNote?: string | null
  notes?: string | null
  importantDates?: unknown
}

export interface StudentApplicationProgress {
  processingStatus: string
  updatedAt: string
  ownerAdminName: string | null
  notes: string | null
  importantDates: { label: string; date: string }[]
}

function normalizeImportantDates(raw: unknown): { label: string; date: string }[] {
  if (Array.isArray(raw)) {
    return raw.filter(
      (item): item is { label: string; date: string } =>
        Boolean(item) && typeof item.label === 'string' && typeof item.date === 'string',
    )
  }
  if (raw && typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>)
      .filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
      .map(([label, date]) => ({ label, date: String(date) }))
  }
  return []
}

function normalizeStudentApplicationProgress(
  raw?: RawStudentApplicationProgress | null,
): StudentApplicationProgress | null {
  const normalizedStatus = normalizeApplicationStatusLabel(
    raw?.processingStatus ?? raw?.status,
  )
  if (!raw || !normalizedStatus) return null
  return {
    processingStatus: normalizedStatus,
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    ownerAdminName: raw.ownerAdminName ?? raw.ownerAdmin?.name ?? null,
    notes: raw.studentVisibleNote ?? raw.notes ?? null,
    importantDates: normalizeImportantDates(raw.importantDates),
  }
}

function normalizeStudentActivity(
  raw: RawStudentActivity,
  fallbackEnquiryId: string,
): LeadActivity {
  return {
    id: raw.id ?? '',
    enquiryId: raw.enquiryId ?? fallbackEnquiryId,
    adminId: raw.adminId ?? null,
    adminName: raw.adminName ?? raw.admin?.name ?? null,
    studentId: raw.studentId ?? null,
    type: (raw.type ?? 'NOTE') as LeadActivity['type'],
    notes: raw.notes ?? '',
    attachments: Array.isArray(raw.attachments)
      ? raw.attachments
          .filter((att): att is ActivityAttachment => Boolean(att && att.url))
          .map((att) => ({
            url: att.url,
            name: att.name || 'Attachment',
            mimeType: att.mimeType,
            size: att.size,
          }))
      : [],
    isInternal: raw.isInternal ?? false,
    followUpAt: raw.followUpAt ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  }
}

function sortActivitiesChronological(activities: LeadActivity[]): LeadActivity[] {
  return [...activities].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime()
    const timeB = new Date(b.createdAt).getTime()
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) return 0
    return timeA - timeB
  })
}

type RawStudentEnquiry = Partial<Enquiry> & {
  university?: { name?: string | null } | null
  updates?: RawStudentActivity[]
  activities?: RawStudentActivity[]
  applicationProgress?: RawStudentApplicationProgress | null
  application?: RawStudentApplicationProgress | null
  applicationRecord?: RawStudentApplicationProgress | null
  processingStatus?: string | null
}

function normalizeStudentEnquiry(
  raw: RawStudentEnquiry,
  progressOverride?: StudentApplicationProgress | null,
): Enquiry {
  const leadStatus = (raw.leadStatus ?? 'NEW') as Enquiry['leadStatus']
  const appStatus =
    progressOverride?.processingStatus ??
    normalizeApplicationStatusLabel(
      raw.applicationProgress?.processingStatus ??
        raw.applicationProgress?.status ??
        raw.application?.processingStatus ??
        raw.application?.status ??
        raw.applicationRecord?.processingStatus ??
        raw.applicationRecord?.status ??
        raw.processingStatus,
    )
  return {
    id: raw.id ?? '',
    referenceNumber: raw.referenceNumber ?? '',
    studentUserId: raw.studentUserId ?? null,
    fullName: raw.fullName ?? '',
    email: raw.email ?? '',
    phone: raw.phone ?? '',
    countryCode: raw.countryCode ?? '',
    destinationCountry: raw.destinationCountry ?? '',
    universityId: raw.universityId ?? null,
    universityName: raw.universityName ?? raw.university?.name ?? null,
    programmeInterest: raw.programmeInterest ?? '',
    studyLevel: raw.studyLevel ?? '',
    intake: raw.intake ?? null,
    message: raw.message ?? '',
    source: (raw.source ?? 'TALK_TO_CONSULTANT') as Enquiry['source'],
    leadStatus,
    studentFacingStatus:
      appStatus ?? raw.studentFacingStatus ?? STUDENT_STATUS_LABELS[leadStatus] ?? String(leadStatus),
    registrationStatus: raw.registrationStatus ?? 'Registered',
    assignedRepId: raw.assignedRepId ?? null,
    assignedRepName: raw.assignedRepName ?? null,
    consentGiven: raw.consentGiven ?? true,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  }
}

export function useStudentDashboard(userId: string) {
  return useQuery({
    queryKey: studentKeys.dashboard(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/dashboard')
        const raw = unwrapEnvelope<{
          summary?: {
            totalEnquiries?: number
            upcomingAppointments?: number
            submittedBlogs?: number
            unreadNotifications?: number
            pendingPayments?: number
            completedPayments?: number
          }
          enquiries?: RawStudentEnquiry[]
          recentEnquiries?: RawStudentEnquiry[]
          appointments?: Appointment[]
          upcomingAppointments?: Appointment[]
          blogs?: BlogPost[]
          recentBlogs?: BlogPost[]
          notifications?: NotificationItem[]
          unreadNotifications?: NotificationItem[]
          pendingPayments?: RawPaymentRecord[]
          completedPayments?: RawPaymentRecord[]
        }>(res.data)

        const enquiries = (raw.enquiries ?? raw.recentEnquiries ?? []).map((item) =>
          normalizeStudentEnquiry(item),
        )
        const appointments = (raw.appointments ?? raw.upcomingAppointments ?? []).map(
          normalizeStudentAppointment,
        )
        const blogs = raw.blogs ?? raw.recentBlogs ?? []
        const notifications = raw.notifications ?? raw.unreadNotifications ?? []
        const pendingPayments = (raw.pendingPayments ?? []).map(normalizePaymentRecord)
        const completedPayments = (raw.completedPayments ?? []).map(normalizePaymentRecord)
        const summary = {
          totalEnquiries: raw.summary?.totalEnquiries ?? enquiries.length,
          upcomingAppointments:
            raw.summary?.upcomingAppointments ??
            appointments.filter((a) => a.status !== 'CANCELLED').length,
          submittedBlogs: raw.summary?.submittedBlogs ?? blogs.length,
          unreadNotifications: raw.summary?.unreadNotifications ?? notifications.length,
          pendingPayments: raw.summary?.pendingPayments ?? pendingPayments.length,
          completedPayments: raw.summary?.completedPayments ?? completedPayments.length,
        }

        return {
          summary,
          enquiries,
          appointments,
          blogs,
          notifications,
          pendingPayments,
          completedPayments,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load student dashboard'))
      }
    },
  })
}

type RawStudentProfilePayload =
  | { user?: User; profile?: StudentProfile }
  | (User & { profile?: StudentProfile })

function normalizeStudentProfilePayload(raw: RawStudentProfilePayload): {
  user?: User
  profile?: StudentProfile
} {
  if ('user' in raw && raw.user) {
    return { user: raw.user, profile: raw.profile }
  }
  const userObj = raw as User & { profile?: StudentProfile }
  if (userObj.id && userObj.email) {
    const { profile, ...user } = userObj
    return { user, profile }
  }
  return { user: undefined, profile: (raw as { profile?: StudentProfile }).profile }
}

export function useStudentProfile(userId: string) {
  return useQuery({
    queryKey: studentKeys.profile(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/profile')
        return normalizeStudentProfilePayload(unwrapEnvelope<RawStudentProfilePayload>(res.data))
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
        return normalizeStudentProfilePayload(unwrapEnvelope<RawStudentProfilePayload>(res.data))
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
        const raw = unwrapEnvelope<RawStudentEnquiry[]>(res.data)
        return Array.isArray(raw) ? raw.map((item) => normalizeStudentEnquiry(item)) : []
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
        const raw = unwrapEnvelope<
          | {
              enquiry: RawStudentEnquiry
              activities?: RawStudentActivity[]
              applicationProgress?: RawStudentApplicationProgress | null
              application?: RawStudentApplicationProgress | null
              applicationRecord?: RawStudentApplicationProgress | null
              payment?: RawPaymentRecord | null
            }
          | (RawStudentEnquiry & { payment?: RawPaymentRecord | null })
        >(res.data)
        const isWrapped = 'enquiry' in raw && Boolean(raw.enquiry)
        const enquirySource = isWrapped
          ? (raw as { enquiry: RawStudentEnquiry & { payment?: RawPaymentRecord | null } }).enquiry
          : (raw as RawStudentEnquiry & { payment?: RawPaymentRecord | null })
        const rawProgress = isWrapped
          ? ((raw as {
              applicationProgress?: RawStudentApplicationProgress | null
              application?: RawStudentApplicationProgress | null
              applicationRecord?: RawStudentApplicationProgress | null
            }).applicationProgress ??
            (raw as { application?: RawStudentApplicationProgress | null }).application ??
            (raw as { applicationRecord?: RawStudentApplicationProgress | null }).applicationRecord ??
            enquirySource.applicationProgress ??
            enquirySource.application ??
            enquirySource.applicationRecord)
          : (enquirySource.applicationProgress ??
            enquirySource.application ??
            enquirySource.applicationRecord)
        const applicationProgress = normalizeStudentApplicationProgress(rawProgress)
        const enquiry = normalizeStudentEnquiry(enquirySource, applicationProgress)
        const rawActivities = isWrapped
          ? ((raw as { activities?: RawStudentActivity[] }).activities ??
            enquirySource.updates ??
            enquirySource.activities ??
            [])
          : (enquirySource.activities ?? enquirySource.updates ?? [])

        const rawPayment = isWrapped
          ? ((raw as { payment?: RawPaymentRecord | null }).payment ?? enquirySource.payment ?? null)
          : (enquirySource.payment ?? null)

        const feeExtras = raw as {
          applicationPayment?: RawPaymentRecord | null
          applicationPaymentStatus?: string | null
          isApplicationFeePaid?: boolean
        }
        const enquiryFeeExtras = enquirySource as {
          applicationPayment?: RawPaymentRecord | null
          applicationPaymentStatus?: string | null
          isApplicationFeePaid?: boolean
        }
        const rawApplicationPayment =
          feeExtras.applicationPayment ??
          enquiryFeeExtras.applicationPayment ??
          (rawPayment?.paymentType === 'APPLICATION_FEE' ? rawPayment : null)
        const applicationPayment = rawApplicationPayment
          ? normalizePaymentRecord(rawApplicationPayment)
          : null

        return {
          enquiry,
          activities: sortActivitiesChronological(
            rawActivities.map((act) => normalizeStudentActivity(act, enquiry.id)),
          ),
          applicationProgress,
          payment: rawPayment ? normalizePaymentRecord(rawPayment) : null,
          applicationPayment,
          applicationPaymentStatus:
            feeExtras.applicationPaymentStatus ??
            enquiryFeeExtras.applicationPaymentStatus ??
            applicationPayment?.status ??
            null,
          isApplicationFeePaid:
            feeExtras.isApplicationFeePaid ??
            enquiryFeeExtras.isApplicationFeePaid ??
            (applicationPayment
              ? String(applicationPayment.status).toUpperCase() === 'PAID' ||
                String(applicationPayment.status).toUpperCase() === 'SUCCESS'
              : false),
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load enquiry details'))
      }
    },
  })
}

export function usePostStudentFollowUp(userId: string, enquiryId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (
      payload: string | { message: string; attachments?: ActivityAttachment[] },
    ) => {
      try {
        const message = typeof payload === 'string' ? payload : payload.message
        const attachments =
          typeof payload === 'string' ? undefined : payload.attachments
        const body: { message: string; attachments?: ActivityAttachment[] } = {
          message,
        }
        if (attachments && attachments.length > 0) {
          body.attachments = attachments
        }
        const res = await apiClient.post(`/student/enquiries/${enquiryId}/follow-ups`, body)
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
        type RawSlot =
          | string
          | { iso?: string; startTime?: string; scheduledAt?: string; available?: boolean }
        const raw = unwrapEnvelope<
          | RawSlot[]
          | { slots?: RawSlot[]; slotsByDate?: Record<string, RawSlot[]> }
        >(res.data)
        const slotList = Array.isArray(raw)
          ? raw
          : raw?.slotsByDate && typeof raw.slotsByDate === 'object'
            ? (raw.slotsByDate[targetDate] ?? [])
            : Array.isArray(raw?.slots)
              ? raw.slots
              : []
        return slotList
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

function normalizeStudentAppointment(raw: Partial<Appointment>): Appointment {
  return {
    id: raw.id ?? '',
    studentId: raw.studentId ?? raw.student?.id ?? '',
    studentName: raw.studentName ?? raw.student?.name ?? 'Student',
    studentEmail: raw.studentEmail ?? raw.student?.email ?? null,
    studentPhone: raw.studentPhone ?? raw.student?.phone ?? null,
    student: raw.student ?? null,
    adminId: raw.adminId ?? raw.admin?.id ?? raw.assignedRep?.id ?? null,
    adminName: raw.adminName ?? raw.admin?.name ?? raw.assignedRep?.name ?? null,
    admin: raw.admin ?? null,
    assignedRep: raw.assignedRep ?? null,
    scheduledAt: raw.scheduledAt ?? new Date().toISOString(),
    type: raw.type ?? 'Initial Consultation',
    locationType: raw.locationType ?? null,
    locationDetails: raw.locationDetails ?? null,
    notes: raw.notes ?? '',
    rescheduleResponseNote: raw.rescheduleResponseNote ?? null,
    status: (raw.status ?? 'PENDING') as Appointment['status'],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

export function useStudentAppointments(userId: string) {
  return useQuery({
    queryKey: studentKeys.appointments(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/student/appointments')
        const raw = unwrapEnvelope<Array<Partial<Appointment>>>(res.data)
        return Array.isArray(raw) ? raw.map(normalizeStudentAppointment) : []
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
      locationType: 'VIRTUAL' | 'PHYSICAL'
      notes: string
    }) => {
      try {
        const res = await apiClient.post('/student/appointments', payload)
        return normalizeStudentAppointment(unwrapEnvelope<Partial<Appointment>>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to book appointment'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.appointments(userId) })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
      queryClient.invalidateQueries({ queryKey: studentKeys.dashboard(userId) })
      queryClient.invalidateQueries({ queryKey: ['crm', 'appointments'] })
    },
  })
}

export function useCancelAppointment(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (appointmentId: string) => {
      try {
        const res = await apiClient.patch(`/student/appointments/${appointmentId}/cancel`)
        return normalizeStudentAppointment(unwrapEnvelope<Partial<Appointment>>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to cancel appointment'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.appointments(userId) })
      queryClient.invalidateQueries({ queryKey: studentKeys.dashboard(userId) })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
      queryClient.invalidateQueries({ queryKey: ['crm', 'appointments'] })
    },
  })
}

export function useRespondToReschedule(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      appointmentId,
      decision,
      reason,
    }: {
      appointmentId: string
      decision: 'ACCEPT' | 'REJECT'
      reason?: string
    }) => {
      try {
        const res = await apiClient.patch(
          `/student/appointments/${appointmentId}/reschedule-response`,
          {
            decision,
            ...(reason?.trim() ? { reason: reason.trim() } : {}),
          },
        )
        return normalizeStudentAppointment(unwrapEnvelope<Partial<Appointment>>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to respond to reschedule'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.appointments(userId) })
      queryClient.invalidateQueries({ queryKey: studentKeys.dashboard(userId) })
      queryClient.invalidateQueries({ queryKey: ['student', 'appointment-slots'] })
      queryClient.invalidateQueries({ queryKey: ['crm', 'appointments'] })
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

export type StudentBlogStatus = 'DRAFT' | 'PENDING_REVIEW'

export function useCreateStudentBlog(userId: string, _authorName?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      title: string
      category: string
      excerpt: string
      content: string
      coverImage?: string
      images?: string[]
      status?: StudentBlogStatus
      submitForReview?: boolean
    }) => {
      try {
        const coverImage = payload.coverImage?.trim()
        const images = (payload.images ?? []).map((u) => u.trim()).filter(Boolean)
        const status: StudentBlogStatus =
          payload.status ?? (payload.submitForReview === false ? 'DRAFT' : 'PENDING_REVIEW')
        const res = await apiClient.post('/student/blogs', {
          title: payload.title,
          content: payload.content,
          excerpt: payload.excerpt,
          category: payload.category,
          images,
          status,
          ...(coverImage ? { coverImage } : {}),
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
      images?: string[]
      status?: StudentBlogStatus
    }) => {
      try {
        const coverImage = payload.coverImage?.trim()
        const res = await apiClient.patch(`/student/blogs/${blogId}`, {
          ...payload,
          ...(payload.coverImage !== undefined
            ? { coverImage: coverImage || undefined }
            : {}),
          ...(payload.images !== undefined
            ? { images: payload.images.map((u) => u.trim()).filter(Boolean) }
            : {}),
        })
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

export function useSubmitStudentBlog(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (blogId: string) => {
      try {
        const res = await apiClient.patch(`/student/blogs/${blogId}/submit`)
        return unwrapEnvelope<BlogPost>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to submit blog for review'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.blogs(userId) })
      queryClient.invalidateQueries({ queryKey: ['cms', 'blogs'] })
    },
  })
}

export type RawPaymentRecord = Partial<StudentPayment> & {
  authorization_url?: string | null
  access_code?: string | null
  metadata?: { description?: string | null } | null
}

export function normalizePaymentRecord(raw: RawPaymentRecord): StudentPayment {
  return {
    id: raw.id ?? '',
    enquiryId: raw.enquiryId ?? raw.enquiry?.id ?? null,
    enquiryReference: raw.enquiryReference ?? raw.enquiry?.referenceNumber ?? null,
    studentId: raw.studentId ?? raw.student?.id ?? null,
    studentName: raw.studentName ?? raw.student?.name ?? null,
    studentEmail: raw.studentEmail ?? raw.student?.email ?? null,
    amount: typeof raw.amount === 'number' ? raw.amount : Number(raw.amount ?? 0),
    currency: raw.currency ?? 'NGN',
    status: raw.status ?? 'PENDING',
    reference: raw.reference ?? '',
    paymentType:
      raw.paymentType ??
      (raw.applicationId ? 'APPLICATION_FEE' : 'PROCESSING_FEE'),
    applicationId: raw.applicationId ?? null,
    destinationCountry: raw.destinationCountry ?? raw.enquiry?.destinationCountry ?? null,
    programmeInterest: raw.programmeInterest ?? raw.enquiry?.programmeInterest ?? null,
    description: raw.description ?? raw.metadata?.description ?? null,
    customMessage: raw.customMessage ?? null,
    authorizationUrl: raw.authorizationUrl ?? raw.authorization_url ?? null,
    accessCode: raw.accessCode ?? raw.access_code ?? null,
    channel: raw.channel ?? null,
    gatewayResponse: raw.gatewayResponse ?? null,
    paidAt: raw.paidAt ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt,
    student: raw.student ?? null,
    enquiry: raw.enquiry ?? null,
  }
}

export function usePaymentConfig(enabled = true) {
  return useQuery({
    queryKey: studentKeys.paymentConfig,
    enabled,
    queryFn: async (): Promise<PaymentConfig> => {
      try {
        const res = await apiClient.get('/payments/config')
        const raw = unwrapEnvelope<Partial<PaymentConfig>>(res.data)
        return {
          enabled: Boolean(raw?.enabled),
          amount: typeof raw?.amount === 'number' ? raw.amount : Number(raw?.amount ?? 0),
          currency: raw?.currency ?? 'NGN',
          description: raw?.description ?? 'FESHIA Application Processing Fee',
          publicKeyConfigured: Boolean(raw?.publicKeyConfigured ?? raw?.publicKey),
          publicKey: raw?.publicKey ?? null,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load payment configuration'))
      }
    },
  })
}

export function useStudentPayments(userId: string) {
  return useQuery({
    queryKey: studentKeys.payments(userId),
    enabled: Boolean(userId),
    queryFn: async (): Promise<StudentPayment[]> => {
      try {
        const res = await apiClient.get('/student/payments')
        const raw = unwrapEnvelope<
          RawPaymentRecord[] | { items?: RawPaymentRecord[]; payments?: RawPaymentRecord[] }
        >(res.data)
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.items)
            ? raw.items
            : Array.isArray(raw?.payments)
              ? raw.payments
              : []
        return list.map(normalizePaymentRecord)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to load payments'))
      }
    },
  })
}

export function useInitializeStudentPayment(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: string | { paymentId: string; callbackUrl?: string }) => {
      const paymentId = typeof payload === 'string' ? payload : payload.paymentId
      const callbackUrl = typeof payload === 'string' ? undefined : payload.callbackUrl
      try {
        const res = await apiClient.post(`/student/payments/${paymentId}/initialize`, {
          ...(callbackUrl ? { callbackUrl } : {}),
        })
        const raw = unwrapEnvelope<{
          reference?: string
          authorizationUrl?: string
          authorization_url?: string
          accessCode?: string
          access_code?: string
          publicKey?: string
          payment?: RawPaymentRecord
        }>(res.data)
        return {
          reference: raw?.reference ?? raw?.payment?.reference ?? '',
          authorizationUrl:
            raw?.authorizationUrl ??
            raw?.authorization_url ??
            raw?.payment?.authorizationUrl ??
            raw?.payment?.authorization_url ??
            null,
          accessCode:
            raw?.accessCode ??
            raw?.access_code ??
            raw?.payment?.accessCode ??
            raw?.payment?.access_code ??
            null,
          publicKey: raw?.publicKey ?? null,
        }
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to initialize Paystack checkout'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.payments(userId) })
    },
  })
}

export function useVerifyStudentPayment(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (reference: string) => {
      try {
        const res = await apiClient.get(
          `/student/payments/verify/${encodeURIComponent(reference)}`,
        )
        return normalizePaymentRecord(unwrapEnvelope<RawPaymentRecord>(res.data))
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to verify payment'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.payments(userId) })
      queryClient.invalidateQueries({ queryKey: studentKeys.enquiries(userId) })
      queryClient.invalidateQueries({ queryKey: ['student', 'enquiry', userId] })
      queryClient.invalidateQueries({ queryKey: studentKeys.dashboard(userId) })
      queryClient.invalidateQueries({ queryKey: ['crm'] })
    },
  })
}

export async function downloadStudentPaymentReceipt(paymentId: string, reference?: string) {
  await downloadPaymentReceipt(
    `/student/payments/${encodeURIComponent(paymentId)}/receipt`,
    reference || paymentId,
  )
}
