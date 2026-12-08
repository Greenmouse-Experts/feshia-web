import { useMutation, useQuery } from '@tanstack/react-query'
import {
  apiClient,
  extractApiError,
  isNetworkOrServerUnavailable,
  setAuthTokens,
  unwrapEnvelope,
} from './client'
import { db } from './mockDb'
import type { User, UserRole } from './types'

export const authKeys = {
  invitation: (token: string) => ['auth', 'invitation', token] as const,
}

interface LoginResponseData {
  accessToken: string
  refreshToken?: string
  user: User
}

export function useLogin() {
  return useMutation({
    mutationFn: async (credentials: {
      email: string
      password: string
    }): Promise<User> => {
      try {
        const res = await apiClient.post('/auth/login', credentials)
        const payload = unwrapEnvelope<LoginResponseData>(res.data)
        if (payload?.accessToken) {
          setAuthTokens(payload.accessToken, payload.refreshToken)
        }
        return payload.user
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Invalid email or password'))
        }
        const user = db.users.find(
          (u) => u.email.toLowerCase() === credentials.email.toLowerCase(),
        )
        if (!user) {
          throw new Error('Invalid email or password. Try a demo role account below.')
        }
        if (user.status === 'INACTIVE') {
          throw new Error('This account has been deactivated. Contact Super Admin.')
        }
        return user
      }
    },
  })
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) => {
      try {
        const res = await apiClient.post('/auth/forgot-password', { email })
        return unwrapEnvelope(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Unable to process password reset'))
        }
        return { ok: true }
      }
    },
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({
      token,
      newPassword,
    }: {
      token: string
      newPassword: string
    }) => {
      try {
        const res = await apiClient.post('/auth/reset-password', {
          token,
          newPassword,
        })
        return unwrapEnvelope<{ message?: string }>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Unable to reset password'))
        }
        return { message: 'Password reset successful (offline preview).' }
      }
    },
  })
}

export type InvitationValidationResult =
  | {
      valid: true
      enquiry: {
        id: string
        referenceNumber: string
        fullName: string
        email: string
        universityName: string | null
        destinationCountry: string
      }
      hasExistingAccount?: boolean
    }
  | {
      valid: false
      reason: string
    }

export function useValidateInvitation(token: string) {
  return useQuery({
    queryKey: authKeys.invitation(token),
    enabled: Boolean(token),
    queryFn: async (): Promise<InvitationValidationResult> => {
      try {
        const res = await apiClient.get('/auth/invitations/validate', {
          params: { token },
        })
        return unwrapEnvelope<InvitationValidationResult>(res.data)
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          return {
            valid: false,
            reason: extractApiError(err, 'Invitation token is invalid or expired.'),
          }
        }
        const inv = db.invitations.find((i) => i.token === token)
        if (!inv) {
          return { valid: false, reason: 'Invitation token is invalid or unrecognized.' }
        }
        if (inv.status === 'USED') {
          return { valid: false, reason: 'This single-use registration link has already been used.' }
        }
        if (inv.status === 'EXPIRED' || new Date(inv.expiresAt).getTime() < Date.now()) {
          return {
            valid: false,
            reason: 'This registration invitation has expired. Request a new link from your FESHIA advisor.',
          }
        }
        const enquiry = db.enquiries.find((e) => e.id === inv.enquiryId)
        if (!enquiry) {
          return { valid: false, reason: 'Associated enquiry record not found.' }
        }
        const existingUser = db.users.find(
          (u) => u.email.toLowerCase() === enquiry.email.toLowerCase(),
        )
        return {
          valid: true,
          enquiry: {
            id: enquiry.id,
            referenceNumber: enquiry.referenceNumber,
            fullName: enquiry.fullName,
            email: enquiry.email,
            universityName: enquiry.universityName,
            destinationCountry: enquiry.destinationCountry,
          },
          hasExistingAccount: Boolean(existingUser),
        }
      }
    },
  })
}

export function useRegisterInvited() {
  return useMutation({
    mutationFn: async ({
      token,
      fullName,
      email,
      phone,
      password,
    }: {
      token: string
      fullName: string
      email: string
      phone: string
      password: string
    }): Promise<User> => {
      try {
        const res = await apiClient.post('/auth/register-invited', {
          token,
          name: fullName,
          phone,
          password,
        })
        const payload = unwrapEnvelope<LoginResponseData>(res.data)
        if (payload?.accessToken) {
          setAuthTokens(payload.accessToken, payload.refreshToken)
        }
        return payload.user
      } catch (err) {
        if (!isNetworkOrServerUnavailable(err)) {
          throw new Error(extractApiError(err, 'Registration failed'))
        }
        const inv = db.invitations.find((i) => i.token === token && i.status === 'SENT')
        if (!inv) throw new Error('Invalid or expired invitation token.')

        const existing = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
        if (existing) {
          throw new Error('An account with this email already exists. Please sign in to link your enquiry.')
        }

        const newUser: User = {
          id: `usr-student-${Date.now()}`,
          name: fullName,
          email,
          phone,
          role: 'REGISTERED_STUDENT',
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
        }
        db.users.push(newUser)
        db.studentProfiles.push({
          id: `prof-${Date.now()}`,
          userId: newUser.id,
          educationLevel: 'Prospective Applicant',
          studyInterest: '',
          preferredDestinations: [],
        })

        inv.status = 'USED'
        inv.usedAt = new Date().toISOString()

        const enq = db.enquiries.find((e) => e.id === inv.enquiryId)
        if (enq) {
          enq.studentUserId = newUser.id
          enq.registrationStatus = 'Registered'
        }

        return newUser
      }
    },
  })
}

export function getDashboardRouteForRole(role: UserRole): string {
  switch (role) {
    case 'REGISTERED_STUDENT':
      return '/student'
    case 'CUSTOMER_REP':
      return '/crm'
    case 'APPLICATION_ADMIN':
      return '/applications'
    case 'ARTICLE_ADMIN':
      return '/cms'
    case 'SUPER_ADMIN':
      return '/admin'
  }
}
