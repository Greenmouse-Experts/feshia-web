import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  clearAuthStorage,
  extract_message,
  getAccessToken,
  setAuthTokens,
  unwrapEnvelope,
} from './client'
import type { User, UserRole } from './types'

const USER_STORAGE_KEY = 'feshia_current_user'

export const authKeys = {
  me: ['auth', 'me'] as const,
  invitation: (token: string) => ['auth', 'invitation', token] as const,
}

interface LoginResponseData {
  accessToken: string
  refreshToken?: string
  user: User
}

export function useLogin() {
  const queryClient = useQueryClient()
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
        throw new Error(extract_message(err, 'Invalid email or password'))
      }
    },
    onSuccess: (user) => {
      if (getAccessToken()) {
        queryClient.setQueryData(authKeys.me, user)
      }
    },
  })
}

export async function fetchCurrentUser(): Promise<User | null> {
  const token = getAccessToken()
  if (!token) return null

  try {
    const res = await apiClient.get('/auth/me')
    const user = unwrapEnvelope<User>(res.data)
    if (typeof window !== 'undefined' && user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
    }
    return user
  } catch (err) {
    if (axios.isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 403)) {
      clearAuthStorage()
    }
    throw new Error(extract_message(err, 'Session expired'))
  }
}

export function useCurrentUser(options?: { enabled?: boolean }) {
  const hasToken = Boolean(getAccessToken())
  return useQuery({
    queryKey: authKeys.me,
    enabled: options?.enabled ?? hasToken,
    retry: false,
    staleTime: 60_000,
    queryFn: fetchCurrentUser,
  })
}

export async function logoutSession(): Promise<void> {
  const token = getAccessToken()
  try {
    if (token) {
      await apiClient.post('/auth/logout')
    }
  } catch (err) {
    throw new Error(extract_message(err, 'Unable to sign out'))
  } finally {
    clearAuthStorage()
  }
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logoutSession,
    onSettled: () => {
      queryClient.removeQueries({ queryKey: authKeys.me })
      queryClient.removeQueries({ queryKey: ['notifications'] })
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
        throw new Error(extract_message(err, 'Unable to process password reset'))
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
        throw new Error(extract_message(err, 'Unable to reset password'))
      }
    },
  })
}

export interface VerifyEmailResult {
  message?: string
  user?: User
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (token: string): Promise<VerifyEmailResult> => {
      try {
        const res = await apiClient.post('/auth/verify-email', { token })
        return unwrapEnvelope<VerifyEmailResult>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Unable to verify email'))
      }
    },
  })
}

export function useChangePassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      currentPassword: string
      newPassword: string
    }): Promise<{ message?: string; user?: User }> => {
      try {
        const res = await apiClient.post('/auth/change-password', payload)
        return unwrapEnvelope<{ message?: string; user?: User }>(res.data)
      } catch (err) {
        throw new Error(extract_message(err, 'Failed to update password'))
      }
    },
    onSuccess: (result) => {
      const existing = queryClient.getQueryData<User | null>(authKeys.me)
      const nextUser = result?.user
        ? result.user
        : existing
          ? { ...existing, mustChangePassword: false }
          : null
      if (nextUser) {
        queryClient.setQueryData(authKeys.me, nextUser)
        if (typeof window !== 'undefined') {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
        }
      }
      queryClient.invalidateQueries({ queryKey: authKeys.me })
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
        if (axios.isAxiosError(err) && err.response && err.response.status >= 400 && err.response.status < 500) {
          return {
            valid: false,
            reason: extract_message(err, 'Invitation token is invalid or expired.'),
          }
        }
        throw new Error(extract_message(err, 'Unable to validate invitation token'))
      }
    },
  })
}

export function useRegisterInvited() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      token,
      fullName,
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
        throw new Error(extract_message(err, 'Registration failed'))
      }
    },
    onSuccess: (user) => {
      if (getAccessToken()) {
        queryClient.setQueryData(authKeys.me, user)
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
