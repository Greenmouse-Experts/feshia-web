import { useEffect, useRef } from 'react'
import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PublicNavbar } from '@/components/layout/PublicNavbar'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { useAuth } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
})

const PLATFORM_POPUP_DELAY_MS = 5000

function PublicLayout() {
  const { user } = useAuth()
  const hasSubmittedEnquiry = useUiStore((s) => s.hasSubmittedEnquiry)
  const hasTriggeredTimedPopup = useUiStore((s) => s.hasTriggeredTimedPopup)
  const prevUserRef = useRef(user)

  useEffect(() => {
    const justLoggedOut = Boolean(prevUserRef.current) && !user
    prevUserRef.current = user

    // Don't immediately re-prompt a user who just signed out.
    if (justLoggedOut || user || hasSubmittedEnquiry || hasTriggeredTimedPopup) return

    const timer = window.setTimeout(() => {
      const state = useUiStore.getState()
      if (
        state.hasSubmittedEnquiry ||
        state.hasTriggeredTimedPopup ||
        state.enquiryModalOpen
      ) {
        return
      }
      state.markTimedPopupTriggered()
      state.openEnquiryModal({
        source: 'TALK_TO_CONSULTANT',
        gateReason: 'TIMED',
      })
    }, PLATFORM_POPUP_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [user, hasSubmittedEnquiry, hasTriggeredTimedPopup])

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}
