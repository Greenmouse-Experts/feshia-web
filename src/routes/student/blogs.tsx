import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { FilePlus2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/store/authStore'
import { useCreateStudentBlog, useStudentBlogs } from '@/api/studentApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/forms/FormField'

const blogSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  category: z.string().min(2, 'Category is required'),
  excerpt: z.string().min(10, 'Short excerpt is required'),
  content: z.string().min(20, 'Article content must be at least 20 characters'),
})

type BlogFormValues = z.infer<typeof blogSchema>

export const Route = createFileRoute('/student/blogs')({
  component: StudentBlogsPage,
})

function StudentBlogsPage() {
  const { user } = useAuth()
  const { data: blogs, isLoading } = useStudentBlogs(user?.id ?? '')
  const createMutation = useCreateStudentBlog(user?.id ?? '', user?.name ?? '')
  const [modalOpen, setModalOpen] = useState(false)

  const form = useForm<BlogFormValues>({
    resolver: zodResolver(blogSchema),
    defaultValues: { title: '', category: 'Student Stories', excerpt: '', content: '' },
  })

  if (isLoading) return <PageLoader label="Loading your blogs..." />

  const submitBlog = async (values: BlogFormValues, submitForReview: boolean) => {
    try {
      await createMutation.mutateAsync({ ...values, submitForReview })
      toast.success(
        submitForReview
          ? 'Blog submitted for Article Admin review!'
          : 'Saved as draft',
      )
      form.reset()
      setModalOpen(false)
    } catch {
      toast.error('Failed to save blog')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Student Blogs"
        description="Share your study abroad journey. Submissions require Article Admin approval before public display."
        actions={
          <Button variant="accent" onClick={() => setModalOpen(true)}>
            <FilePlus2 className="h-4 w-4" />
            Write New Article
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {(blogs ?? []).map((post) => (
          <Card key={post.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">{post.category}</p>
                <CardTitle className="mt-1">{post.title}</CardTitle>
              </div>
              <StatusBadge status={post.status} />
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">{post.excerpt}</p>
              {post.rejectionReason && (
                <p className="rounded-md bg-red-50 p-2 text-xs text-destructive">
                  Rejection Note: {post.rejectionReason}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Write a Student Blog</DialogTitle>
          </DialogHeader>
          <form className="space-y-4">
            <FormField label="Article Title" required error={form.formState.errors.title?.message}>
              <Input placeholder="e.g. Navigating UK Tier 4 Visa Biometrics" {...form.register('title')} />
            </FormField>
            <FormField label="Category" required error={form.formState.errors.category?.message}>
              <Input {...form.register('category')} />
            </FormField>
            <FormField label="Short Excerpt" required error={form.formState.errors.excerpt?.message}>
              <Input placeholder="1-2 sentence summary..." {...form.register('excerpt')} />
            </FormField>
            <FormField label="Article Content" required error={form.formState.errors.content?.message}>
              <Textarea rows={6} placeholder="Write your story..." {...form.register('content')} />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={createMutation.isPending}
                onClick={form.handleSubmit((v) => submitBlog(v, false))}
              >
                Save Draft
              </Button>
              <Button
                type="button"
                variant="accent"
                disabled={createMutation.isPending}
                onClick={form.handleSubmit((v) => submitBlog(v, true))}
              >
                Submit for Review
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
