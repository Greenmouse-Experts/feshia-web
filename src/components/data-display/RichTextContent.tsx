import { cn } from '@/lib/utils'
import { isRichTextEmpty, toRichTextHtml } from '@/lib/richText'

interface RichTextContentProps {
  content?: string | null
  className?: string
  emptyFallback?: string
}

export function RichTextContent({
  content,
  className,
  emptyFallback = '',
}: RichTextContentProps) {
  if (isRichTextEmpty(content)) {
    return emptyFallback ? <p className={className}>{emptyFallback}</p> : null
  }

  const html = toRichTextHtml(content)

  return (
    <div
      className={cn(
        'max-w-none text-foreground [&_p]:mb-3 [&_p:last-child]:mb-0 [&_h1]:mt-5 [&_h1]:mb-2.5 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1.5 [&_h4]:text-base [&_h4]:font-semibold [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-xs [&_hr]:my-4 [&_hr]:border-border',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
