import { useEffect, useState } from "react";
import { Eye, Send } from "lucide-react";
import { toast } from "sonner";
import { extract_message } from "@/api/client";
import type { Enquiry, RegistrationInvitation } from "@/api/types";
import { useSendProspectEmail } from "@/api/crmApi";
import { useAuth } from "@/store/authStore";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/forms/FormField";

interface EmailComposerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: Enquiry;
  invitation: RegistrationInvitation | null;
}

export function EmailComposerModal({
  open,
  onOpenChange,
  lead,
  invitation,
}: EmailComposerModalProps) {
  const { user } = useAuth();
  const sendMutation = useSendProspectEmail(lead.id);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [previewMode, setPreviewMode] = useState(false);

  const previewToken =
    invitation?.token ?? `fsh-inv-${lead.referenceNumber.toLowerCase()}`;
  const registrationUrl = `${typeof window !== "undefined" ? window.location.origin : "https://feshia.com"}/auth/register?token=${previewToken}`;

  useEffect(() => {
    if (open) {
      setSubject(
        `Update on Your FESHIA Instituition Enquiry (${lead.referenceNumber})`,
      );
      setMessage(
        `Thank you for contacting FESHIA regarding your interest in ${lead.universityName ?? lead.destinationCountry} (${lead.programmeInterest}). We have reviewed your enquiry and are ready to guide you on the next steps.`,
      );
      setPreviewMode(false);
    }
  }, [open, lead]);

  const fullTemplate = `Dear ${lead.fullName},

${message}

Enquiry Reference: ${lead.referenceNumber}

To make it easier for you to follow up on your enquiry, please create your FESHIA student account using your personalized registration link below:
${registrationUrl}

How to get started:
1. Click the registration link above.
2. Complete the registration form using your email address (${lead.email}).
3. Log in to your FESHIA Student Dashboard to view and follow up on your linked enquiry.

Best regards,
${user?.name ?? "FESHIA Advisor"}
FESHIA — Student Advisory Team`;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    try {
      await sendMutation.mutateAsync({
        subject,
        body: fullTemplate,
        senderId: user?.id ?? "usr-rep-1",
        senderName: user?.name ?? "Customer Rep",
      });
      toast.success("Email sent with personalized registration invitation!");
      onOpenChange(false);
    } catch (err) {
      toast.error(extract_message(err, "Failed to send email"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Send Branded Email & Registration Link</DialogTitle>
          <DialogDescription>
            Recipient: {lead.email} • Single-use invitation link is
            automatically injected.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPreviewMode((p) => !p)}
          >
            <Eye className="h-3.5 w-3.5" />
            {previewMode ? "Edit Message" : "Preview Full Email"}
          </Button>
        </div>

        {previewMode ? (
          <div className="rounded-xl border border-border bg-secondary/40 p-4 text-xs whitespace-pre-wrap leading-relaxed font-sans">
            <p className="font-bold text-sm mb-2">Subject: {subject}</p>
            {fullTemplate}
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-4">
            <FormField label="Subject" required>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </FormField>
            <FormField
              label="Personalized Message"
              required
              hint="The FESHIA header, enquiry reference, and unique registration link are appended automatically."
            >
              <Textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={sendMutation.isPending}
              >
                <Send className="h-4 w-4" />
                {sendMutation.isPending ? "Sending..." : "Send Email"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
