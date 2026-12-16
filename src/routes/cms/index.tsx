import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { CheckCircle2, Clock, Eye, FileText, MoreHorizontal, Pencil, Plus, Trash2, XCircle, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  useCmsBlogs,
  useDeleteCmsBlog,
  useModerateBlog,
  useSaveCmsBlog,
  useUpdateCmsBlog,
} from '@/api/cmsApi'
import { extract_message } from '@/api/client'
import type { BlogPost, BlogStatus } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { RichTextContent } from '@/components/data-display/RichTextContent'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FormField } from '@/components/forms/FormField'
import {
  ImageGalleryUploadField,
  ImageUploadField,
} from '@/components/forms/ImageUploadField'
import { RichTextEditor } from '@/components/forms/RichTextEditor'
import { isRichTextEmpty, sanitizeRichTextHtml } from '@/lib/richText'
import { formatDate } from '@/lib/utils'

export const Route = createFileRoute('/cms/')({
  component: CmsBlogsPage,
})

const BLOG_STATUSES: BlogStatus[] = ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED']

const BLOG_STATUS_META: Record<BlogStatus, { label: string; icon: LucideIcon }> = {
  DRAFT: { label: 'Move to Draft', icon: FileText },
  PENDING_REVIEW: { label: 'Mark Pending Review', icon: Clock },
  APPROVED: { label: 'Publish (Approved)', icon: CheckCircle2 },
  REJECTED: { label: 'Mark Rejected', icon: XCircle },
}

function CmsBlogsPage() {
  const { user } = useAuth()
  const { data: blogs, isLoading, isError, error, refetch } = useCmsBlogs()
  const saveMutation = useSaveCmsBlog()
  const updateMutation = useUpdateCmsBlog()
  const deleteMutation = useDeleteCmsBlog()
  const moderateMutation = useModerateBlog()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BlogPost | null>(null)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Admissions Guide')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [selectedBlogId, setSelectedBlogId] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const isSaving = saveMutation.isPending || updateMutation.isPending

  if (isLoading) return <PageLoader label="Loading blogs..." />
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Educational Blogs"
          description="Create, edit, and publish official FESHIA educational articles and study abroad guides."
        />
        <ErrorState
          title="Failed to load educational blogs"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const openCreate = () => {
    setEditing(null)
    setTitle('')
    setCategory('Admissions Guide')
    setExcerpt('')
    setContent('')
    setCoverImage('')
    setImages([])
    setOpen(true)
  }

  const openEdit = (post: BlogPost) => {
    setEditing(post)
    setTitle(post.title)
    setCategory(post.category)
    setExcerpt(post.excerpt)
    setContent(post.content)
    setCoverImage((post.coverImage ?? '').trim())
    setImages(
      Array.from(
        new Set((post.images ?? []).map((url) => url.trim()).filter(Boolean)),
      ),
    )
    setOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSaving || !title.trim()) return
    if (isRichTextEmpty(content)) {
      toast.error('Article content is required')
      return
    }
    const cleanContent = sanitizeRichTextHtml(content)
    const trimmedCover = coverImage.trim()
    const cleanImages = Array.from(
      new Set(images.map((url) => url.trim()).filter(Boolean)),
    )
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          blogId: editing.id,
          title,
          category,
          excerpt,
          content: cleanContent,
          coverImage: trimmedCover || undefined,
          images: cleanImages,
        })
        toast.success('Article updated!')
      } else {
        await saveMutation.mutateAsync({
          title,
          category,
          excerpt,
          content: cleanContent,
          coverImage: trimmedCover || undefined,
          images: cleanImages.length > 0 ? cleanImages : undefined,
          status: 'APPROVED',
          authorId: user?.id ?? 'usr-art-1',
          authorName: user?.name ?? 'Article Admin',
        })
        toast.success('Official article published!')
      }
      setEditing(null)
      setTitle('')
      setExcerpt('')
      setContent('')
      setCoverImage('')
      setImages([])
      setOpen(false)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save article'))
    }
  }

  const selectedBlog = (blogs ?? []).find((b) => b.id === selectedBlogId) ?? null
  const canModerateSelected =
    selectedBlog?.authorType === 'STUDENT' && selectedBlog.status === 'PENDING_REVIEW'

  const openDetails = (post: BlogPost, startRejecting = false) => {
    setSelectedBlogId(post.id)
    setRejecting(startRejecting)
    setRejectionReason('')
  }

  const closeDetails = () => {
    setSelectedBlogId(null)
    setRejecting(false)
    setRejectionReason('')
  }

  const handleApprove = async (post: BlogPost) => {
    try {
      await moderateMutation.mutateAsync({ blogId: post.id, decision: 'APPROVED' })
      toast.success('Article approved and published.')
      closeDetails()
    } catch (err) {
      toast.error(extract_message(err, 'Failed to approve article'))
    }
  }

  const handleReject = async () => {
    if (!selectedBlog) return
    const reason = rejectionReason.trim()
    if (!reason) {
      toast.error('Please enter a rejection reason for the student.')
      return
    }
    try {
      await moderateMutation.mutateAsync({
        blogId: selectedBlog.id,
        decision: 'REJECTED',
        rejectionReason: reason,
      })
      toast.success('Article rejected.')
      closeDetails()
    } catch (err) {
      toast.error(extract_message(err, 'Failed to reject article'))
    }
  }

  const handleSetStatus = async (post: BlogPost, nextStatus: BlogStatus) => {
    try {
      await updateMutation.mutateAsync({ blogId: post.id, status: nextStatus })
      toast.success(`Article status set to ${nextStatus}.`)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to update article status'))
    }
  }

  const handleDelete = async (post: BlogPost) => {
    try {
      await deleteMutation.mutateAsync(post.id)
      toast.success('Article deleted')
    } catch (err) {
      toast.error(extract_message(err, 'Delete failed'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Educational Blogs"
        description="Create, edit, and publish official FESHIA educational articles and study abroad guides."
        actions={
          <Button variant="accent" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Official Article
          </Button>
        }
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Published</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(blogs ?? []).map((b) => (
              <TableRow
                key={b.id}
                className="cursor-pointer"
                onClick={() => openDetails(b)}
              >
                <TableCell className="font-medium">{b.title}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {b.authorName} ({b.authorType})
                </TableCell>
                <TableCell className="text-sm">{b.category}</TableCell>
                <TableCell>
                  <StatusBadge status={b.status} />
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDate(b.publishedAt)}
                </TableCell>
                <TableCell className="text-right">
                  <div onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="outline" aria-label="Article actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem onSelect={() => openDetails(b)}>
                          <Eye className="h-4 w-4" /> View details
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => openEdit(b)}>
                          <Pencil className="h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        {b.authorType === 'STUDENT' && b.status === 'PENDING_REVIEW' && (
                          <>
                            <DropdownMenuItem
                              disabled={moderateMutation.isPending}
                              onSelect={() => void handleApprove(b)}
                            >
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Approve
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={moderateMutation.isPending}
                              onSelect={() => openDetails(b, true)}
                            >
                              <XCircle className="h-4 w-4 text-destructive" /> Reject
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>Set status</DropdownMenuLabel>
                        {BLOG_STATUSES.filter(
                          (s) =>
                            s !== b.status &&
                            !(
                              b.authorType === 'STUDENT' &&
                              b.status === 'PENDING_REVIEW' &&
                              (s === 'APPROVED' || s === 'REJECTED')
                            ),
                        ).map((s) => {
                          const meta = BLOG_STATUS_META[s]
                          const StatusIcon = meta.icon
                          return (
                            <DropdownMenuItem
                              key={s}
                              disabled={updateMutation.isPending}
                              onSelect={() => void handleSetStatus(b, s)}
                            >
                              <StatusIcon className="h-4 w-4" /> {meta.label}
                            </DropdownMenuItem>
                          )
                        })}
                        <DropdownMenuItem
                          disabled={deleteMutation.isPending}
                          className="text-destructive hover:bg-accent focus:bg-accent"
                          onSelect={() => void handleDelete(b)}
                        >
                          <Trash2 className="h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit Educational Article' : 'Publish Official Educational Article'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <FormField label="Title" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </FormField>
            <FormField label="Category" required>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} required />
            </FormField>
            <FormField label="Excerpt" required>
              <Input value={excerpt} onChange={(e) => setExcerpt(e.target.value)} required />
            </FormField>
            <FormField label="Content" htmlFor="cms-blog-content" required>
              <RichTextEditor
                key={`blog-content-${editing?.id ?? 'new'}`}
                id="cms-blog-content"
                value={content}
                onChange={setContent}
                disabled={isSaving}
                placeholder="Write the full educational article with headings, lists, and links..."
                minHeightClassName="min-h-[180px]"
              />
            </FormField>
            <FormField
              label="Cover Image"
              htmlFor="cms-blog-cover-image"
              hint="Optional. Upload a cover image for the article banner or paste an image URL."
            >
              <ImageUploadField
                id="cms-blog-cover-image"
                folder="blogs"
                value={coverImage}
                onChange={setCoverImage}
                disabled={isSaving}
                previewAlt="Cover image preview"
              />
            </FormField>
            <FormField
              label="Gallery Images"
              htmlFor="cms-blog-gallery-images"
              hint="Optional. Upload, reorder, or remove gallery images for this article."
            >
              <ImageGalleryUploadField
                id="cms-blog-gallery-images"
                folder="blogs"
                value={images}
                onChange={setImages}
                disabled={isSaving}
                previewAlt="Gallery image"
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={isSaving}>
                {editing ? 'Save Changes' : 'Publish Article'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedBlog)}
        onOpenChange={(open) => {
          if (!open) closeDetails()
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {selectedBlog && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedBlog.title}</DialogTitle>
                <DialogDescription>
                  {selectedBlog.authorName} ({selectedBlog.authorType}) •{' '}
                  {selectedBlog.category}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedBlog.status} />
                  <span className="text-xs text-muted-foreground">
                    Published: {formatDate(selectedBlog.publishedAt)}
                  </span>
                </div>

                {selectedBlog.coverImage && (
                  <img
                    src={selectedBlog.coverImage}
                    alt=""
                    className="h-44 w-full rounded-lg object-cover"
                  />
                )}

                {selectedBlog.excerpt && (
                  <p className="leading-relaxed text-muted-foreground">
                    {selectedBlog.excerpt}
                  </p>
                )}

                <RichTextContent content={selectedBlog.content} />

                {(selectedBlog.images?.filter(Boolean).length ?? 0) > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {selectedBlog.images
                      ?.filter(Boolean)
                      .map((url) => (
                        <img
                          key={url}
                          src={url}
                          alt=""
                          loading="lazy"
                          className="h-24 w-full rounded-lg object-cover"
                        />
                      ))}
                  </div>
                )}

                {selectedBlog.status === 'REJECTED' && selectedBlog.rejectionReason && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs">
                    <p className="mb-1 font-semibold text-destructive">
                      Rejection reason
                    </p>
                    <p className="text-foreground">{selectedBlog.rejectionReason}</p>
                  </div>
                )}

                {canModerateSelected &&
                  (rejecting ? (
                    <div className="space-y-3 rounded-xl border border-border bg-secondary/30 p-4">
                      <FormField
                        label="Rejection Reason"
                        hint="Shared with the student so they can revise and resubmit."
                        required
                      >
                        <Textarea
                          rows={3}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Explain what needs to change before this can be published..."
                        />
                      </FormField>
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={moderateMutation.isPending}
                          onClick={() => {
                            setRejecting(false)
                            setRejectionReason('')
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={moderateMutation.isPending}
                          onClick={() => void handleReject()}
                        >
                          {moderateMutation.isPending
                            ? 'Rejecting...'
                            : 'Confirm Rejection'}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={moderateMutation.isPending}
                        onClick={() => setRejecting(true)}
                      >
                        <XCircle className="h-4 w-4 text-destructive" />
                        Reject Article
                      </Button>
                      <Button
                        type="button"
                        variant="accent"
                        disabled={moderateMutation.isPending}
                        onClick={() => void handleApprove(selectedBlog)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve & Publish
                      </Button>
                    </div>
                  ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
