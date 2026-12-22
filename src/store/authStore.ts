import { useCallback, useEffect } from 'react'
import { atom, useAtom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import { useQueryClient } from '@tanstack/react-query'
import type { User } from '@/api/types'
import { authKeys, useCurrentUser, useLogout } from '@/api/authApi'
import { getAccessToken } from '@/api/client'
import { useUiStore } from '@/store/uiStore'

export const currentUserAtom = atomWithStorage<User | null>('feshia_current_user', null)
export const readNotificationIdsAtom = atom<string[]>([])

export function useAuth() {
  const [user, setUser] = useAtom(currentUserAtom)
  const queryClient = useQueryClient()
  const hasToken = Boolean(getAccessToken())
  const currentUserQuery = useCurrentUser({ enabled: hasToken })
  const logoutMutation = useLogout()

  useEffect(() => {
    const onCleared = () => setUser(null)
    window.addEventListener('feshia:auth-cleared', onCleared)
    return () => window.removeEventListener('feshia:auth-cleared', onCleared)
  }, [setUser])

  useEffect(() => {
    if (!hasToken || !currentUserQuery.data) return
    const nextUser = currentUserQuery.data
    setUser((prev) => {
      if (
        prev &&
        prev.id === nextUser.id &&
        prev.name === nextUser.name &&
        prev.email === nextUser.email &&
        prev.phone === nextUser.phone &&
        prev.role === nextUser.role &&
        prev.status === nextUser.status &&
        prev.emailVerifiedAt === nextUser.emailVerifiedAt &&
        prev.mustChangePassword === nextUser.mustChangePassword
      ) {
        return prev
      }
      return nextUser
    })
  }, [hasToken, currentUserQuery.data, setUser])

  const login = useCallback(
    (nextUser: User) => {
      setUser(nextUser)
      if (getAccessToken()) {
        queryClient.setQueryData(authKeys.me, nextUser)
      }
    },
    [queryClient, setUser],
  )

  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync()
    } finally {
      setUser(null)
      // Prevent guest-only enquiry popups from firing immediately after logout.
      const ui = useUiStore.getState()
      ui.closeEnquiryModal()
      ui.markTimedPopupTriggered()
    }
  }, [logoutMutation, setUser])

  return {
    user,
    isAuthenticated: Boolean(user),
    isValidatingSession: hasToken && currentUserQuery.isLoading,
    login,
    logout,
  }
}
