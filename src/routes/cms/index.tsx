import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  useCmsBlogs,
  useDeleteCmsBlog,
  useSaveCmsBlog,
  useUpdateCmsBlog,
} from '@/api/cmsApi'
import { extract_message } from '@/api/client'
import type { BlogPost } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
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

function CmsBlogsPage() {
  const { user } = useAuth()
  const { data: blogs, isLoading, isError, error, refetch } = useCmsBlogs()
  const saveMutation = useSaveCmsBlog()
  const updateMutation = useUpdateCmsBlog()
  const deleteMutation = useDeleteCmsBlog()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BlogPost | null>(null)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Admissions Guide')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [images, setImages] = useState<string[]>([])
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
              <TableRow key={b.id}>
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
                  <div className="inline-flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => openEdit(b)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={deleteMutation.isPending}
                      onClick={async () => {
                        try {
                          await deleteMutation.mutateAsync(b.id)
                          toast.success('Article deleted')
                        } catch (err) {
                          toast.error(extract_message(err, 'Delete failed'))
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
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
    </div>
  )
}
