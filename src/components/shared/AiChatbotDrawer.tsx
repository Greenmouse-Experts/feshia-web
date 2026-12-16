import { useState } from "react";
import {
  AlertCircle,
  Bot,
  Send,
  Sparkles,
  UserRoundCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUiStore } from "@/store/uiStore";
import { useAiChat } from "@/api/publicApi";
import { extract_message } from "@/api/client";

export function AiChatbotDrawer() {
  const {
    isChatOpen,
    closeChat,
    chatMessages,
    addChatMessage,
    openEnquiryModal,
  } = useUiStore();
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatMutation = useAiChat();

  if (!isChatOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || chatMutation.isPending) return;

    setChatError(null);
    addChatMessage({
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    });
    setInput("");

    try {
      const res = await chatMutation.mutateAsync({
        message: trimmed,
        sessionId,
      });
      if (res.sessionId) setSessionId(res.sessionId);

      addChatMessage({
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: res.reply,
        sources: res.sources,
        showConsultantCta: true,
      });
    } catch (err) {
      const msg = extract_message(
        err,
        "Failed to get a response from FESHIA AI.",
      );
      setChatError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 flex h-[540px] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
      <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold">FESHIA AI Assistant</p>
            <p className="text-[11px] text-slate-300">
              Study Abroad & Admissions Guide
            </p>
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
        Informational AI only — does not guarantee institution admission or visa
        approval.
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {chatMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-white"
                  : "bg-secondary text-foreground"
              }`}
            >
              {msg.content}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 border-t border-border/60 pt-1.5 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Sources:{" "}
                  </span>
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
                  closeChat();
                  openEnquiryModal({ source: "AI_CHATBOT" });
                }}
              >
                <UserRoundCheck className="h-3.5 w-3.5 text-accent" />
                Talk to a Consultant
              </Button>
            )}
          </div>
        ))}
        {chatMutation.isPending && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-accent" />
            Searching approved sources...
          </div>
        )}
        {chatError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <p className="font-medium">Unable to reach FESHIA AI</p>
              <p className="text-muted-foreground">{chatError}</p>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about UK, Canada, Germany..."
          className="h-9"
        />
        <Button
          type="submit"
          size="icon"
          variant="accent"
          disabled={chatMutation.isPending}
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
