import type { MouseEvent } from 'react'
import { useAuth } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'

export interface UniversityGateTarget {
  id: string
  name: string
  country: string
}

/**
 * Provides click handlers that gate institution detail pages and official
 * university website links behind the enquiry popup form until submitted.
 * Logged-in users are never gated — the form is for guests only.
 */
export function useUniversityGate() {
  const { user } = useAuth()
  const hasSubmittedEnquiry = useUiStore((s) => s.hasSubmittedEnquiry)
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  const handleDetailsClick = (
    e: MouseEvent,
    uni: UniversityGateTarget,
  ) => {
    if (user || hasSubmittedEnquiry) return
    e.preventDefault()
    openEnquiryModal({
      source: 'UNIVERSITY_KNOW_MORE',
      universityId: uni.id,
      universityName: uni.name,
      destinationCountry: uni.country,
      pendingRedirectTo: `/universities/${uni.id}`,
      gateReason: 'INSTITUTION_DETAILS',
    })
  }

  const handleWebsiteClick = (
    e: MouseEvent,
    uni: UniversityGateTarget,
    websiteUrl: string,
    options?: { programmeInterest?: string },
  ) => {
    if (user || hasSubmittedEnquiry) return
    e.preventDefault()
    openEnquiryModal({
      source: 'UNIVERSITY_KNOW_MORE',
      universityId: uni.id,
      universityName: uni.name,
      destinationCountry: uni.country,
      programmeInterest: options?.programmeInterest,
      pendingExternalUrl: websiteUrl,
      gateReason: 'UNIVERSITY_WEBSITE',
    })
  }

  return {
    hasSubmittedEnquiry,
    handleDetailsClick,
    handleWebsiteClick,
  }
}
