import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, FilePenLine, FilePlus2, Pencil, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/store/authStore'
import { extract_message } from '@/api/client'
import {
  type StudentBlogStatus,
  useCreateStudentBlog,
  useStudentBlogs,
  useSubmitStudentBlog,
  useUpdateStudentBlog,
} from '@/api/studentApi'
import type { BlogPost } from '@/api/types'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { RichTextContent } from '@/components/data-display/RichTextContent'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/forms/FormField'
import { ImageGalleryUploadField } from '@/components/forms/ImageUploadField'
import { RichTextEditor } from '@/components/forms/RichTextEditor'
import { sanitizeRichTextHtml, stripRichText } from '@/lib/richText'
import { formatDate } from '@/lib/utils'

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

function StudentBlogsPage() {
  const { user } = useAuth()
  const blogsQuery = useStudentBlogs(user?.id ?? '')
  const { data: blogs, isLoading } = blogsQuery
  const createMutation = useCreateStudentBlog(user?.id ?? '', user?.name ?? '')
  const updateMutation = useUpdateStudentBlog(user?.id ?? '')
  const submitMutation = useSubmitStudentBlog(user?.id ?? '')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null)
  const [viewingBlog, setViewingBlog] = useState<BlogPost | null>(null)
  const [images, setImages] = useState<string[]>([])
  const [statusActionBlogId, setStatusActionBlogId] = useState<string | null>(null)
  const isSaving =
    createMutation.isPending || updateMutation.isPending || submitMutation.isPending

  const form = useForm<BlogFormValues>({
    resolver: zodResolver(blogSchema),
    defaultValues: { title: '', category: 'Student Stories', excerpt: '', content: '' },
  })

  if (isLoading) return <PageLoader label="Loading your blogs..." />

  const openCreate = () => {
    setEditingBlog(null)
    form.reset({ title: '', category: 'Student Stories', excerpt: '', content: '' })
    setImages([])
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
    setImages(
      Array.from(new Set((post.images ?? []).map((url) => url.trim()).filter(Boolean))),
    )
    setModalOpen(true)
  }

  const handlePublishBlog = async (post: BlogPost) => {
    setStatusActionBlogId(post.id)
    try {
      const updated = await submitMutation.mutateAsync(post.id)
      if (viewingBlog?.id === post.id) {
        setViewingBlog(updated)
      }
      toast.success('Blog published for Article Admin review!')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to publish blog for review'))
    } finally {
      setStatusActionBlogId(null)
    }
  }

  const handleUpdateBlogStatus = async (post: BlogPost, status: StudentBlogStatus) => {
    setStatusActionBlogId(post.id)
    try {
      const updated = await updateMutation.mutateAsync({
        blogId: post.id,
        status,
      })
      if (viewingBlog?.id === post.id) {
        setViewingBlog(updated)
      }
      toast.success(
        status === 'DRAFT'
          ? 'Blog moved back to draft'
          : 'Blog submitted for Article Admin review!',
      )
    } catch (err) {
      toast.error(extract_message(err, 'Failed to update blog status'))
    } finally {
      setStatusActionBlogId(null)
    }
  }

  const submitBlog = async (values: BlogFormValues, status: StudentBlogStatus) => {
    const cleanValues = {
      ...values,
      content: sanitizeRichTextHtml(values.content),
    }
    const cleanImages = Array.from(
      new Set(images.map((url) => url.trim()).filter(Boolean)),
    )
    const submitForReview = status === 'PENDING_REVIEW'
    try {
      if (editingBlog) {
        await updateMutation.mutateAsync({
          blogId: editingBlog.id,
          ...cleanValues,
          images: cleanImages,
          status,
        })
        toast.success(
          submitForReview
            ? editingBlog.status === 'PENDING_REVIEW'
              ? 'Blog submission updated!'
              : 'Blog submitted for Article Admin review!'
            : 'Saved as draft',
        )
      } else {
        await createMutation.mutateAsync({
          ...cleanValues,
          images: cleanImages,
          status,
        })
        toast.success(
          submitForReview
            ? 'Blog submitted for Article Admin review!'
            : 'Saved as draft',
        )
      }
      form.reset()
      setEditingBlog(null)
      setImages([])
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
          {(blogs ?? []).map((post) => {
            const previewText = stripRichText(post.content) || post.excerpt
            const isEditable =
              post.status === 'PENDING_REVIEW' ||
              post.status === 'REJECTED' ||
              post.status === 'DRAFT'
            return (
              <Card key={post.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="flex flex-row items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{post.category}</p>
                      <CardTitle className="mt-1">
                        <button
                          type="button"
                          onClick={() => setViewingBlog(post)}
                          className="text-left transition-colors hover:text-accent cursor-pointer"
                        >
                          {post.title}
                        </button>
                      </CardTitle>
                    </div>
                    <StatusBadge status={post.status} />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {post.excerpt && post.excerpt !== previewText && (
                      <p className="text-xs font-medium text-foreground/85 line-clamp-2">
                        {post.excerpt}
                      </p>
                    )}
                    <p className="text-sm leading-relaxed text-muted-foreground line-clamp-5">
                      {previewText}
                    </p>
                    {post.rejectionReason && (
                      <p className="rounded-md bg-red-50 p-2 text-xs text-destructive">
                        Rejection Note: {post.rejectionReason}
                      </p>
                    )}
                  </CardContent>
                </div>
                <div className="flex flex-wrap items-center gap-2 px-6 pb-6 pt-1">
                  <Button size="sm" variant="outline" onClick={() => setViewingBlog(post)}>
                    <Eye className="h-3.5 w-3.5" />
                    Read Full
                  </Button>
                  {isEditable && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isSaving}
                      onClick={() => openEdit(post)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {post.status === 'REJECTED' ? 'Edit & Resubmit' : 'Edit'}
                    </Button>
                  )}
                  {(post.status === 'DRAFT' || post.status === 'REJECTED') && (
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={isSaving}
                      onClick={() => handlePublishBlog(post)}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {statusActionBlogId === post.id && submitMutation.isPending
                        ? 'Publishing...'
                        : 'Publish'}
                    </Button>
                  )}
                  {post.status === 'PENDING_REVIEW' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isSaving}
                      onClick={() => handleUpdateBlogStatus(post, 'DRAFT')}
                    >
                      <FilePenLine className="h-3.5 w-3.5" />
                      {statusActionBlogId === post.id && updateMutation.isPending
                        ? 'Updating...'
                        : 'Move to Draft'}
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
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
                    disabled={isSaving}
                    placeholder="Write your story with headings, lists, and links..."
                    minHeightClassName="min-h-[180px]"
                  />
                )}
              />
            </FormField>
            <FormField
              label="Article Images"
              htmlFor="student-blog-images"
              hint="Optional. Upload photos for your article (the first image is used as the cover if no cover is set)."
            >
              <ImageGalleryUploadField
                key={`student-blog-images-${editingBlog?.id ?? 'new'}`}
                id="student-blog-images"
                folder="blogs"
                value={images}
                onChange={setImages}
                disabled={isSaving}
                previewAlt="Blog image"
                placeholder="Drag and drop article photos, or click to upload"
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={form.handleSubmit((v) => submitBlog(v, 'DRAFT'))}
              >
                Save Draft
              </Button>
              <Button
                type="button"
                variant="accent"
                disabled={isSaving}
                onClick={form.handleSubmit((v) => submitBlog(v, 'PENDING_REVIEW'))}
              >
                {editingBlog?.status === 'PENDING_REVIEW'
                  ? 'Save Changes'
                  : 'Submit for Review'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(viewingBlog)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setViewingBlog(null)
        }}
      >
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          {viewingBlog && (
            <>
              <DialogHeader className="space-y-2 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{viewingBlog.category}</Badge>
                  <StatusBadge status={viewingBlog.status} />
                  {viewingBlog.publishedAt && (
                    <span className="text-xs text-muted-foreground">
                      {formatDate(viewingBlog.publishedAt)}
                    </span>
                  )}
                </div>
                <DialogTitle className="text-xl font-bold leading-snug">
                  {viewingBlog.title}
                </DialogTitle>
                {viewingBlog.excerpt && (
                  <DialogDescription className="text-sm text-muted-foreground">
                    {viewingBlog.excerpt}
                  </DialogDescription>
                )}
              </DialogHeader>

              <div className="space-y-5">
                {viewingBlog.rejectionReason && (
                  <p className="rounded-lg border border-destructive/20 bg-red-50 p-3 text-xs text-destructive">
                    Rejection Note: {viewingBlog.rejectionReason}
                  </p>
                )}

                {(viewingBlog.coverImage || (viewingBlog.images && viewingBlog.images.length > 0)) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from(
                      new Set(
                        [viewingBlog.coverImage, ...(viewingBlog.images ?? [])]
                          .map((u) => u?.trim())
                          .filter((u): u is string => Boolean(u)),
                      ),
                    ).map((imgUrl, idx) => (
                      <div
                        key={imgUrl}
                        className="aspect-video overflow-hidden rounded-xl border border-border bg-muted"
                      >
                        <img
                          src={imgUrl}
                          alt={`${viewingBlog.title} image ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-xl border border-border bg-secondary/20 p-4 sm:p-5">
                  <RichTextContent
                    content={viewingBlog.content}
                    className="text-sm leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={() => setViewingBlog(null)}>
                    Close
                  </Button>
                  {(viewingBlog.status === 'PENDING_REVIEW' ||
                    viewingBlog.status === 'REJECTED' ||
                    viewingBlog.status === 'DRAFT') && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSaving}
                      onClick={() => {
                        const target = viewingBlog
                        setViewingBlog(null)
                        openEdit(target)
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {viewingBlog.status === 'REJECTED' ? 'Edit & Resubmit' : 'Edit'}
                    </Button>
                  )}
                  {viewingBlog.status === 'PENDING_REVIEW' && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSaving}
                      onClick={() => handleUpdateBlogStatus(viewingBlog, 'DRAFT')}
                    >
                      <FilePenLine className="h-3.5 w-3.5" />
                      {statusActionBlogId === viewingBlog.id && updateMutation.isPending
                        ? 'Updating...'
                        : 'Move to Draft'}
                    </Button>
                  )}
                  {(viewingBlog.status === 'DRAFT' || viewingBlog.status === 'REJECTED') && (
                    <Button
                      type="button"
                      variant="accent"
                      disabled={isSaving}
                      onClick={() => handlePublishBlog(viewingBlog)}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {statusActionBlogId === viewingBlog.id && submitMutation.isPending
                        ? 'Publishing...'
                        : 'Publish'}
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
