import { create } from 'zustand'
import type { EnquirySource } from '@/api/types'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: { label: string; url: string }[]
  showConsultantCta?: boolean
}

const ENQUIRY_SUBMITTED_STORAGE_KEY = 'feshia_enquiry_submitted'
const TIMED_POPUP_STORAGE_KEY = 'feshia_timed_enquiry_shown'

function readSessionFlag(key: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function writeSessionFlag(key: string): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(key, '1')
  } catch {
    // Ignore storage errors (e.g. private mode restrictions)
  }
}

export type EnquiryGateReason =
  | 'TIMED'
  | 'INSTITUTION_DETAILS'
  | 'UNIVERSITY_WEBSITE'

export interface EnquiryContextPrefill {
  universityId?: string | null
  universityName?: string | null
  destinationCountry?: string
  programmeInterest?: string
  source: EnquirySource
  pendingRedirectTo?: string | null
  pendingExternalUrl?: string | null
  gateReason?: EnquiryGateReason | null
}

interface UiState {
  isChatOpen: boolean
  chatMessages: ChatMessage[]
  enquiryModalOpen: boolean
  enquiryPrefill: EnquiryContextPrefill
  hasSubmittedEnquiry: boolean
  hasTriggeredTimedPopup: boolean
  openChat: () => void
  closeChat: () => void
  toggleChat: () => void
  addChatMessage: (msg: ChatMessage) => void
  openEnquiryModal: (prefill?: Partial<EnquiryContextPrefill>) => void
  closeEnquiryModal: () => void
  markEnquirySubmitted: () => void
  markTimedPopupTriggered: () => void
}

export const useUiStore = create<UiState>((set) => ({
  isChatOpen: false,
  chatMessages: [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am the FESHIA Study Abroad Assistant. Ask me about universities, study destinations (UK, USA, Canada, Germany, China, Russia), visa timelines, or scholarships. Note: AI guidance is informational and does not guarantee admission or visa approval.',
      showConsultantCta: false,
    },
  ],
  enquiryModalOpen: false,
  enquiryPrefill: {
    source: 'TALK_TO_CONSULTANT',
  },
  hasSubmittedEnquiry: readSessionFlag(ENQUIRY_SUBMITTED_STORAGE_KEY),
  hasTriggeredTimedPopup: readSessionFlag(TIMED_POPUP_STORAGE_KEY),
  openChat: () => set({ isChatOpen: true }),
  closeChat: () => set({ isChatOpen: false }),
  toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),
  addChatMessage: (msg) =>
    set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  openEnquiryModal: (prefill) =>
    set({
      enquiryModalOpen: true,
      enquiryPrefill: {
        source: prefill?.source ?? 'TALK_TO_CONSULTANT',
        universityId: prefill?.universityId ?? null,
        universityName: prefill?.universityName ?? null,
        destinationCountry: prefill?.destinationCountry ?? '',
        programmeInterest: prefill?.programmeInterest ?? '',
        pendingRedirectTo: prefill?.pendingRedirectTo ?? null,
        pendingExternalUrl: prefill?.pendingExternalUrl ?? null,
        gateReason: prefill?.gateReason ?? null,
      },
    }),
  closeEnquiryModal: () => set({ enquiryModalOpen: false }),
  markEnquirySubmitted: () => {
    writeSessionFlag(ENQUIRY_SUBMITTED_STORAGE_KEY)
    writeSessionFlag(TIMED_POPUP_STORAGE_KEY)
    set({ hasSubmittedEnquiry: true, hasTriggeredTimedPopup: true })
  },
  markTimedPopupTriggered: () => {
    writeSessionFlag(TIMED_POPUP_STORAGE_KEY)
    set({ hasTriggeredTimedPopup: true })
  },
}))
