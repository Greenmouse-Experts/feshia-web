import { useState } from 'react'
import { Bot, Send, Sparkles, UserRoundCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUiStore } from '@/store/uiStore'
import { db } from '@/api/mockDb'

export function AiChatbotDrawer() {
  const { isChatOpen, closeChat, chatMessages, addChatMessage, openEnquiryModal } =
    useUiStore()
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)

  if (!isChatOpen) return null

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isTyping) return

    addChatMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    })
    setInput('')
    setIsTyping(true)

    setTimeout(() => {
      const q = trimmed.toLowerCase()
      const matchedUni = db.universities.find(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.country.toLowerCase().includes(q) ||
          q.includes(u.country.split(' ')[0].toLowerCase()),
      )

      const reply = matchedUni
        ? `Here is what our cached directory shows for ${matchedUni.name} (${matchedUni.country}): ${matchedUni.overview ?? 'Institutional overview available on the university page.'} Remember: AI guidance does not guarantee admission or visa approval.`
        : `For "${trimmed}", FESHIA supports destinations across the UK, USA, Canada, Germany, China, and Russia. Would you like to speak directly with an Edufacts Consulting advisor for personalized eligibility and scholarship guidance?`

      addChatMessage({
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: reply,
        sources: matchedUni
          ? [
              {
                label: `${matchedUni.name} (${matchedUni.sources[0]?.provider ?? 'Directory'})`,
                url: matchedUni.website ?? 'https://feshia.com',
              },
            ]
          : undefined,
        showConsultantCta: true,
      })
      setIsTyping(false)
    }, 380)
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex h-[540px] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
      <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold">FESHIA AI Assistant</p>
            <p className="text-[11px] text-slate-300">Study Abroad & Admissions Guide</p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeChat}
          className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          aria-label="Close chatbot"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800">
        Informational AI only — does not guarantee university admission or visa approval.
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {chatMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-primary text-white'
                  : 'bg-secondary text-foreground'
              }`}
            >
              {msg.content}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 border-t border-border/60 pt-1.5 text-xs">
                  <span className="font-medium text-muted-foreground">Sources: </span>
                  {msg.sources.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent underline"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
            {msg.showConsultantCta && (
              <Button
                size="sm"
                variant="outline"
                className="mt-1.5 text-xs"
                onClick={() => {
                  closeChat()
                  openEnquiryModal({ source: 'AI_CHATBOT' })
                }}
              >
                <UserRoundCheck className="h-3.5 w-3.5 text-accent" />
                Talk to a Consultant
              </Button>
            )}
          </div>
        ))}
        {isTyping && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-accent" />
            Searching approved sources...
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border p-3">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about UK, Canada, Germany..."
          className="h-9"
        />
        <Button type="submit" size="icon" variant="accent" disabled={isTyping}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  )
}
