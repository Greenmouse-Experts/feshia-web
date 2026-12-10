import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { FilePlus2, ImageOff, Pencil, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/store/authStore'
import { extract_message } from '@/api/client'
import {
  useCreateStudentBlog,
  useStudentBlogs,
  useUpdateStudentBlog,
} from '@/api/studentApi'
import type { BlogPost } from '@/api/types'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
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
import { RichTextEditor } from '@/components/forms/RichTextEditor'
import { sanitizeRichTextHtml, stripRichText } from '@/lib/richText'

const blogSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  category: z.string().min(2, 'Category is required'),
  excerpt: z.string().min(10, 'Short excerpt is required'),
  content: z
    .string()
    .refine(
      (val) => stripRichText(val).length >= 20,
      'Article content must be at least 20 characters',
    ),
})

type BlogFormValues = z.infer<typeof blogSchema>

export const Route = createFileRoute('/student/blogs')({
  component: StudentBlogsPage,
})

function parseImageUrls(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/\r?\n/)
        .map((url) => url.trim())
        .filter(Boolean),
    ),
  )
}

function ImagePreviewThumb({
  url,
  alt,
  onRemove,
}: {
  url: string
  alt: string
  onRemove?: () => void
}) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="group relative aspect-video overflow-hidden rounded-md border border-border bg-muted">
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-1 text-center text-[10px] text-muted-foreground">
          <ImageOff className="h-3.5 w-3.5" />
          <span className="w-full truncate px-1">Preview unavailable</span>
        </div>
      ) : (
        <img
          src={url}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${alt}`}
          className="absolute top-1 right-1 rounded-full bg-slate-950/75 p-0.5 text-white opacity-90 transition-opacity hover:bg-slate-950 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

function StudentBlogsPage() {
  const { user } = useAuth()
  const blogsQuery = useStudentBlogs(user?.id ?? '')
  const { data: blogs, isLoading } = blogsQuery
  const createMutation = useCreateStudentBlog(user?.id ?? '', user?.name ?? '')
  const updateMutation = useUpdateStudentBlog(user?.id ?? '')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null)
  const [imagesText, setImagesText] = useState('')

  const form = useForm<BlogFormValues>({
    resolver: zodResolver(blogSchema),
    defaultValues: { title: '', category: 'Student Stories', excerpt: '', content: '' },
  })

  if (isLoading) return <PageLoader label="Loading your blogs..." />

  const openCreate = () => {
    setEditingBlog(null)
    form.reset({ title: '', category: 'Student Stories', excerpt: '', content: '' })
    setImagesText('')
    setModalOpen(true)
  }

  const openEdit = (post: BlogPost) => {
    setEditingBlog(post)
    form.reset({
      title: post.title,
      category: post.category,
      excerpt: post.excerpt,
      content: post.content,
    })
    setImagesText((post.images ?? []).filter(Boolean).join('\n'))
    setModalOpen(true)
  }

  const parsedImages = parseImageUrls(imagesText)

  const handleRemoveImage = (targetUrl: string) => {
    setImagesText(parsedImages.filter((url) => url !== targetUrl).join('\n'))
  }

  const submitBlog = async (values: BlogFormValues, submitForReview: boolean) => {
    const cleanValues = {
      ...values,
      content: sanitizeRichTextHtml(values.content),
    }
    try {
      if (editingBlog) {
        await updateMutation.mutateAsync({
          blogId: editingBlog.id,
          ...cleanValues,
          images: parsedImages,
        })
        toast.success('Blog submission updated!')
      } else {
        await createMutation.mutateAsync({
          ...cleanValues,
          images: parsedImages,
          submitForReview,
        })
        toast.success(
          submitForReview
            ? 'Blog submitted for Article Admin review!'
            : 'Saved as draft',
        )
      }
      form.reset()
      setEditingBlog(null)
      setImagesText('')
      setModalOpen(false)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save blog'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Student Blogs"
        description="Share your study abroad journey. Submissions require Article Admin approval before public display."
        actions={
          <Button variant="accent" onClick={openCreate}>
            <FilePlus2 className="h-4 w-4" />
            Write New Article
          </Button>
        }
      />

      {blogsQuery.isError ? (
        <ErrorState
          title="Unable to load your blogs"
          error={blogsQuery.error}
          onRetry={() => blogsQuery.refetch()}
        />
      ) : (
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
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{post.excerpt}</p>
                {post.rejectionReason && (
                  <p className="rounded-md bg-red-50 p-2 text-xs text-destructive">
                    Rejection Note: {post.rejectionReason}
                  </p>
                )}
                {(post.status === 'PENDING_REVIEW' ||
                  post.status === 'REJECTED' ||
                  post.status === 'DRAFT') && (
                  <Button size="sm" variant="outline" onClick={() => openEdit(post)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit & Resubmit
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingBlog ? 'Update Student Blog' : 'Write a Student Blog'}
            </DialogTitle>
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
            <FormField
              label="Article Content"
              htmlFor="student-blog-content"
              required
              error={form.formState.errors.content?.message}
            >
              <Controller
                name="content"
                control={form.control}
                render={({ field }) => (
                  <RichTextEditor
                    key={`student-blog-content-${editingBlog?.id ?? 'new'}`}
                    id="student-blog-content"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={createMutation.isPending || updateMutation.isPending}
                    placeholder="Write your story with headings, lists, and links..."
                    minHeightClassName="min-h-[180px]"
                  />
                )}
              />
            </FormField>
            <FormField
              label="Image URLs"
              htmlFor="student-blog-images"
              hint="Optional. Enter one image URL per line (the first image is used as the cover if no cover is set)."
            >
              <Textarea
                id="student-blog-images"
                rows={3}
                placeholder={'https://example.com/photo-1.jpg\nhttps://example.com/photo-2.jpg'}
                value={imagesText}
                onChange={(e) => setImagesText(e.target.value)}
              />
              {parsedImages.length > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {parsedImages.map((url, idx) => (
                    <ImagePreviewThumb
                      key={url}
                      url={url}
                      alt={`Blog image ${idx + 1}`}
                      onRemove={() => handleRemoveImage(url)}
                    />
                  ))}
                </div>
              )}
            </FormField>
            <div className="flex justify-end gap-2">
              {!editingBlog && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={createMutation.isPending}
                  onClick={form.handleSubmit((v) => submitBlog(v, false))}
                >
                  Save Draft
                </Button>
              )}
              <Button
                type="button"
                variant="accent"
                disabled={createMutation.isPending || updateMutation.isPending}
                onClick={form.handleSubmit((v) => submitBlog(v, true))}
              >
                {editingBlog ? 'Save Changes' : 'Submit for Review'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
