import { atom, useAtom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import type { User } from '@/api/types'
import { clearAuthStorage } from '@/api/client'

export const currentUserAtom = atomWithStorage<User | null>('feshia_current_user', null)
export const readNotificationIdsAtom = atom<string[]>([])

export function useAuth() {
  const [user, setUser] = useAtom(currentUserAtom)
  return {
    user,
    isAuthenticated: Boolean(user),
    login: (nextUser: User) => setUser(nextUser),
    logout: () => {
      clearAuthStorage()
      setUser(null)
    },
  }
}
