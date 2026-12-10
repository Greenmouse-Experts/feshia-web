import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { useCmsBlogs, useModerateBlog } from '@/api/cmsApi'
import { extract_message } from '@/api/client'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { RichTextContent } from '@/components/data-display/RichTextContent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const Route = createFileRoute('/cms/moderation')({
  component: CmsModerationPage,
})

function CmsModerationPage() {
  const { data: blogs, isLoading, isError, error, refetch } = useCmsBlogs()
  const moderateMutation = useModerateBlog()
  const [reasons, setReasons] = useState<Record<string, string>>({})

  if (isLoading) return <PageLoader label="Loading moderation queue..." />
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Student Blog Moderation"
          description="Review student-submitted articles before they appear on the public website."
        />
        <ErrorState
          title="Failed to load moderation queue"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const pending = (blogs ?? []).filter(
    (b) => b.authorType === 'STUDENT' && b.status === 'PENDING_REVIEW',
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Blog Moderation"
        description="Review student-submitted articles before they appear on the public website."
      />

      {pending.length === 0 ? (
        <EmptyState
          title="Moderation queue is clear"
          description="All student blog submissions have been reviewed."
        />
      ) : (
        <div className="space-y-4">
          {pending.map((post) => (
            <Card key={post.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>{post.title}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    By {post.authorName} • {post.category}
                  </p>
                </div>
                <StatusBadge status={post.status} />
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm font-medium">{post.excerpt}</p>
                <RichTextContent
                  content={post.content}
                  className="rounded-lg bg-secondary/50 p-3 text-sm text-muted-foreground"
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Input
                    placeholder="Rejection reason (required if rejecting)..."
                    value={reasons[post.id] ?? ''}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    className="flex-1"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={moderateMutation.isPending}
                      onClick={async () => {
                        try {
                          await moderateMutation.mutateAsync({
                            blogId: post.id,
                            decision: 'APPROVED',
                          })
                          toast.success('Student blog approved & published!')
                        } catch (err) {
                          toast.error(extract_message(err, 'Failed to approve article'))
                        }
                      }}
                    >
                      <Check className="h-4 w-4" />
                      Approve & Publish
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={moderateMutation.isPending}
                      onClick={async () => {
                        try {
                          await moderateMutation.mutateAsync({
                            blogId: post.id,
                            decision: 'REJECTED',
                            rejectionReason: reasons[post.id] || 'Editorial guidelines not met.',
                          })
                          toast.info('Submission rejected with feedback')
                        } catch (err) {
                          toast.error(extract_message(err, 'Failed to reject article'))
                        }
                      }}
                    >
                      <X className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
