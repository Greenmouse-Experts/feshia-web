import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Calendar,
  ExternalLink,
  FileText,
  GitCommitHorizontal,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Paperclip,
  Phone,
  Send,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { uploadMediaFile } from "@/api/uploadsApi";
import type {
  ActivityAttachment,
  ActivityType,
  LeadActivity,
} from "@/api/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface ChatMessageInput {
  message: string;
  attachments: ActivityAttachment[];
}

interface EnquiryChatThreadProps {
  entries: ThreadEntry[];
  title: string;
  subtitle?: string;
  meta?: string;
  headerActions?: ReactNode;
  composerControls?: ReactNode;
  counterpartName?: string;
  ownLabel?: string;
  initialEntryLabel?: string;
  isSending?: boolean;
  onSendMessage?: (input: ChatMessageInput) => Promise<void>;
  placeholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  ariaLabel?: string;
  className?: string;
}

const ADVISOR_TYPE_META: Record<
  Exclude<ActivityType, "STATUS_CHANGE" | "STUDENT_FOLLOWUP">,
  { label: string; icon: LucideIcon; pillClass: string }
> = {
  CALL: { label: "Call", icon: Phone, pillClass: "bg-emerald-600 text-white" },
  EMAIL: { label: "Email", icon: Mail, pillClass: "bg-sky-600 text-white" },
  MEETING: {
    label: "Meeting",
    icon: Calendar,
    pillClass: "bg-violet-600 text-white",
  },
  NOTE: {
    label: "Note",
    icon: FileText,
    pillClass: "bg-amber-400 text-amber-950",
  },
};

export interface ThreadEntry {
  id: string;
  type: ActivityType;
  notes: string;
  attachments?: ActivityAttachment[];
  createdAt: string;
  adminName: string | null;
  isInitialEnquiry?: boolean;
  isInternal?: boolean;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function AttachmentList({
  attachments,
  variant = "default",
}: {
  attachments?: ActivityAttachment[];
  variant?: "default" | "inverse";
}) {
  if (!attachments || attachments.length === 0) return null;
  const inverse = variant === "inverse";
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {attachments.map((att, idx) => {
        const isImage = Boolean(att.mimeType?.startsWith("image/"));
        const Icon = isImage ? ImageIcon : FileText;
        const sizeLabel = formatFileSize(att.size);
        return (
          <a
            key={`${att.url}-${idx}`}
            href={att.url}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
              inverse
                ? "border-white/40 bg-white/15 text-white hover:border-white/70 hover:bg-white/25"
                : "border-border bg-background/80 text-foreground hover:border-accent/60 hover:bg-background"
            }`}
          >
            <Icon
              className={`h-3.5 w-3.5 shrink-0 ${inverse ? "text-white" : "text-accent"}`}
            />
            <span className="truncate max-w-[180px] font-medium">
              {att.name}
            </span>
            {sizeLabel && (
              <span
                className={`shrink-0 text-[10px] ${inverse ? "text-white/75" : "text-muted-foreground"}`}
              >
                ({sizeLabel})
              </span>
            )}
            <ExternalLink
              className={`h-3 w-3 shrink-0 ${inverse ? "text-white/75" : "text-muted-foreground"}`}
            />
          </a>
        );
      })}
    </div>
  );
}

function formatMessageDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatChatDayHeader(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;

  const formatted = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

  const todayKey = getDateKey(new Date().toISOString());
  const yesterdayKey = getDateKey(
    new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  );
  const targetKey = getDateKey(dateStr);

  if (targetKey === todayKey) return `Today · ${formatted}`;
  if (targetKey === yesterdayKey) return `Yesterday · ${formatted}`;
  return formatted;
}

function getDateKey(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function SystemStatusPill({ entry }: { entry: ThreadEntry }) {
  return (
    <div className="flex justify-center py-1">
      <div className="inline-flex max-w-[92%] flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-amber-500 bg-amber-400 px-3.5 py-1.5 text-xs text-amber-950 shadow-md shadow-amber-500/25">
        <GitCommitHorizontal className="h-3.5 w-3.5 shrink-0 text-amber-950" />
        <span className="font-semibold">{entry.notes}</span>
        <span className="shrink-0 tabular-nums text-[11px] text-amber-900/75">
          {formatMessageDateTime(entry.createdAt)}
        </span>
      </div>
    </div>
  );
}

function StudentMessageBubble({
  entry,
  ownLabel,
  initialLabel,
}: {
  entry: ThreadEntry;
  ownLabel: string;
  initialLabel: string;
}) {
  return (
    <div className="flex items-start justify-end gap-2.5">
      <div className="flex min-w-0 max-w-[85%] flex-col items-end sm:max-w-[75%]">
        <div className="mb-1 flex flex-wrap items-center justify-end gap-2 px-1 text-[11px] text-muted-foreground">
          {entry.isInitialEnquiry && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground shadow-sm">
              {initialLabel}
            </span>
          )}
          <span className="font-bold text-accent">{ownLabel}</span>
          <span className="tabular-nums">
            {formatMessageDateTime(entry.createdAt)}
          </span>
        </div>
        <div className="w-fit max-w-full rounded-2xl rounded-br-sm border border-pink-700/40 bg-gradient-to-br from-pink-600 to-pink-800 px-4 py-3 text-sm leading-relaxed text-white shadow-md shadow-pink-600/30">
          {entry.notes && (
            <p className="whitespace-pre-wrap break-words">{entry.notes}</p>
          )}
          <AttachmentList attachments={entry.attachments} variant="inverse" />
        </div>
      </div>
      <div
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-600 to-pink-800 text-white shadow-md shadow-pink-600/30 ring-2 ring-pink-600/15"
        aria-hidden="true"
      >
        <User className="h-4 w-4" />
      </div>
    </div>
  );
}

function AdvisorMessageBubble({
  entry,
  fallbackAdvisorName,
}: {
  entry: ThreadEntry;
  fallbackAdvisorName: string;
}) {
  const advisorName = entry.adminName ?? fallbackAdvisorName;
  const meta =
    ADVISOR_TYPE_META[entry.type as keyof typeof ADVISOR_TYPE_META] ??
    ADVISOR_TYPE_META.NOTE;
  const TypeIcon = meta.icon;

  return (
    <div className="flex max-w-[88%] items-start gap-2.5 sm:max-w-[78%]">
      <div
        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-zinc-600 text-[11px] font-bold text-primary-foreground shadow-md ring-2 ring-primary/15 w"
        aria-hidden="true"
      >
        {getInitials(advisorName)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-1.5 px-0.5 text-[11px] text-muted-foreground">
          <span className="font-bold text-foreground">{advisorName}</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm ${meta.pillClass}`}
          >
            <TypeIcon className="h-3 w-3" />
            {meta.label}
          </span>
          {entry.isInternal && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-amber-950 shadow-sm">
              <Lock className="h-3 w-3" />
              Internal
            </span>
          )}
          <span className="tabular-nums">
            {formatMessageDateTime(entry.createdAt)}
          </span>
        </div>
        <div className="rounded-2xl rounded-tl-sm border border-primary bg-primary px-4 py-3 text-sm leading-relaxed text-white shadow-md shadow-primary/25 w-fit">
          {entry.notes && (
            <p className="whitespace-pre-wrap break-words">{entry.notes}</p>
          )}
          <AttachmentList attachments={entry.attachments} variant="inverse" />
        </div>
      </div>
    </div>
  );
}

export function buildThreadEntries(
  enquiryMessage: string,
  enquiryCreatedAt: string,
  activities: LeadActivity[],
): ThreadEntry[] {
  const trimmedInitial = enquiryMessage.trim();
  const hasInitialActivity =
    trimmedInitial.length > 0 &&
    activities.some(
      (act) =>
        act.type === "STUDENT_FOLLOWUP" && act.notes.trim() === trimmedInitial,
    );

  const entries: ThreadEntry[] = [];
  if (trimmedInitial && !hasInitialActivity) {
    entries.push({
      id: "initial-enquiry",
      type: "STUDENT_FOLLOWUP",
      notes: trimmedInitial,
      createdAt: enquiryCreatedAt,
      adminName: null,
      isInitialEnquiry: true,
    });
  }

  for (const act of activities) {
    entries.push({
      id: act.id,
      type: act.type,
      notes: act.notes,
      attachments: act.attachments,
      createdAt: act.createdAt,
      adminName: act.adminName,
      isInternal: act.isInternal,
    });
  }

  return [...entries].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) return 0;
    return timeA - timeB;
  });
}

export function EnquiryChatThread({
  entries,
  title,
  subtitle,
  meta,
  headerActions,
  composerControls,
  counterpartName = "FESHIA Advisor",
  ownLabel = "You",
  initialEntryLabel = "Initial enquiry",
  isSending = false,
  onSendMessage,
  placeholder = "Write a follow-up message or attach documents...",
  emptyTitle = "No updates yet",
  emptyDescription = "Send a follow-up message below to connect directly with your FESHIA advisor.",
  ariaLabel = "Advisor conversation",
  className = "flex h-[620px] flex-col overflow-hidden lg:h-[calc(100vh-11.5rem)] lg:min-h-[560px] lg:max-h-[820px]",
}: EnquiryChatThreadProps) {
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<ActivityAttachment[]>([]);
  const [uploadingCount, setUploadingCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const threadScrollRef = useRef<HTMLDivElement>(null);
  const hasInitializedScrollRef = useRef(false);
  const prevEntryCountRef = useRef(0);

  useEffect(() => {
    const el = threadScrollRef.current;
    if (!el || entries.length === 0) return;
    if (!hasInitializedScrollRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
      hasInitializedScrollRef.current = true;
      prevEntryCountRef.current = entries.length;
      return;
    }
    if (entries.length > prevEntryCountRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      prevEntryCountRef.current = entries.length;
    }
  }, [entries.length]);

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  };

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setUploadingCount((c) => c + files.length);
    try {
      const results = await Promise.allSettled(
        files.map(async (file) => {
          const uploaded = await uploadMediaFile(file, {
            folder: "documents",
            resourceType: "auto",
          });
          return {
            url: uploaded.secure_url,
            name: file.name,
            mimeType: file.type || undefined,
            size: file.size || uploaded.bytes || undefined,
          } satisfies ActivityAttachment;
        }),
      );

      const succeeded: ActivityAttachment[] = [];
      let failed = 0;
      for (const r of results) {
        if (r.status === "fulfilled") {
          succeeded.push(r.value);
        } else {
          failed += 1;
        }
      }

      if (succeeded.length > 0) {
        setAttachments((prev) => [...prev, ...succeeded]);
      }
      if (failed > 0) {
        toast.error(
          `${failed} file${failed > 1 ? "s" : ""} failed to upload. Please try again.`,
        );
      }
    } finally {
      setUploadingCount((c) => Math.max(0, c - files.length));
    }
  };

  const sendMessage = async () => {
    const trimmed = message.trim();
    if (
      (!trimmed && attachments.length === 0) ||
      isSending ||
      uploadingCount > 0 ||
      !onSendMessage
    ) {
      return;
    }
    try {
      await onSendMessage({ message: trimmed, attachments });
      setMessage("");
      setAttachments([]);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    } catch {
      // The consumer surfaces the error; keep the draft so it can be retried.
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <Card className={className}>
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-600 to-pink-800 text-white shadow-md shadow-pink-600/30">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            {meta && (
              <p className="truncate font-mono text-xs text-muted-foreground">
                {meta}
              </p>
            )}
            <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
              {title}
            </h1>
            {subtitle && (
              <p className="truncate text-xs text-muted-foreground sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {headerActions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {headerActions}
          </div>
        )}
      </header>

      <div
        ref={threadScrollRef}
        className="flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-secondary/80 via-background to-background px-4 py-5 sm:px-6"
        role="log"
        aria-label={ariaLabel}
      >
        {entries.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-pink-600 to-pink-800 text-white shadow-md shadow-pink-600/30">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {emptyDescription}
            </p>
          </div>
        ) : (
          entries.map((entry, idx) => {
            const currentDay = getDateKey(entry.createdAt);
            const prevDay =
              idx > 0 ? getDateKey(entries[idx - 1].createdAt) : null;
            const showDateDivider = currentDay !== prevDay;

            return (
              <div key={entry.id} className="space-y-3">
                {showDateDivider && (
                  <div className="flex justify-center py-1">
                    <span className="rounded-full bg-primary px-3.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-sm">
                      {formatChatDayHeader(entry.createdAt)}
                    </span>
                  </div>
                )}
                {entry.type === "STATUS_CHANGE" ? (
                  <SystemStatusPill entry={entry} />
                ) : entry.type === "STUDENT_FOLLOWUP" ? (
                  <StudentMessageBubble
                    entry={entry}
                    ownLabel={ownLabel}
                    initialLabel={initialEntryLabel}
                  />
                ) : (
                  <AdvisorMessageBubble
                    entry={entry}
                    fallbackAdvisorName={counterpartName}
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      {onSendMessage && (
        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-border bg-card p-3 sm:p-4"
        >
          {attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {attachments.map((att, idx) => (
                <span
                  key={`${att.url}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <span className="max-w-[160px] truncate font-medium">
                    {att.name}
                  </span>
                  {att.size ? (
                    <span className="text-[10px] text-muted-foreground">
                      ({formatFileSize(att.size)})
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) =>
                        prev.filter((_, i) => i !== idx),
                      )
                    }
                    aria-label={`Remove ${att.name}`}
                    className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {composerControls}

          <div className="flex items-end gap-2 rounded-xl border border-input bg-background px-3 py-2 shadow-sm transition-shadow focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx,.txt,.csv"
              className="hidden"
              onChange={(e) => void handleFilesSelected(e)}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isSending || uploadingCount > 0}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach documents or images"
              title="Attach documents or images"
              className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
            >
              {uploadingCount > 0 ? (
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
              ) : (
                <Paperclip className="h-4 w-4" />
              )}
            </Button>
            <textarea
              ref={textareaRef}
              rows={1}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                resizeTextarea(e.target);
              }}
              onKeyDown={handleKeyDown}
              disabled={isSending}
              aria-label="Follow-up message"
              placeholder={placeholder}
              className="max-h-36 min-h-[24px] flex-1 resize-none bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            <Button
              type="submit"
              variant="accent"
              size="sm"
              disabled={
                (!message.trim() && attachments.length === 0) ||
                isSending ||
                uploadingCount > 0
              }
              aria-label="Send follow-up message"
              className="h-9 shrink-0 rounded-lg px-3.5"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </>
              )}
            </Button>
          </div>
          <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">
            {uploadingCount > 0
              ? `Uploading ${uploadingCount} file${uploadingCount > 1 ? "s" : ""}...`
              : "Attach PDFs, Word docs, or images • Enter to send, Shift+Enter for new line"}
          </p>
        </form>
      )}
    </Card>
  );
}
