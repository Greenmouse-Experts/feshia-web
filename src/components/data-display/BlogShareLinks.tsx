import { useState } from "react";
import { Check, Copy, Facebook, Linkedin, Mail, Twitter } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface BlogShareLinksProps {
  title: string;
  url: string;
}

export function BlogShareLinks({ title, url }: BlogShareLinksProps) {
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const links = [
    {
      label: "Share on X",
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      icon: Twitter,
      external: true,
    },
    {
      label: "Share on Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: Facebook,
      external: true,
    },
    {
      label: "Share on LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: Linkedin,
      external: true,
    },
    {
      label: "Share via Email",
      href: `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
      icon: Mail,
      external: false,
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Article link copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy the article link");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 border-y border-border py-4">
      <span className="text-sm font-medium text-muted-foreground">
        Share this article
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {links.map(({ label, href, icon: Icon, external }) => (
          <Button
            key={label}
            asChild
            variant="outline"
            size="icon"
            title={label}
            aria-label={label}
          >
            <a
              href={href}
              {...(external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              <Icon className="h-4 w-4" />
            </a>
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="icon"
          title={copied ? "Link copied" : "Copy link"}
          aria-label={copied ? "Link copied" : "Copy link"}
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
