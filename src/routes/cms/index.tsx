import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { ImageOff, Pencil, Plus, Trash2, X } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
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
import { formatDate } from '@/lib/utils'

export const Route = createFileRoute('/cms/')({
  component: CmsBlogsPage,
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
  const [imagesText, setImagesText] = useState('')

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
    setImagesText('')
    setOpen(true)
  }

  const openEdit = (post: BlogPost) => {
    setEditing(post)
    setTitle(post.title)
    setCategory(post.category)
    setExcerpt(post.excerpt)
    setContent(post.content)
    setCoverImage(post.coverImage ?? '')
    setImagesText((post.images ?? []).filter(Boolean).join('\n'))
    setOpen(true)
  }

  const parsedImages = parseImageUrls(imagesText)

  const handleRemoveGalleryImage = (targetUrl: string) => {
    setImagesText(parsedImages.filter((url) => url !== targetUrl).join('\n'))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    const trimmedCover = coverImage.trim()
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          blogId: editing.id,
          title,
          category,
          excerpt,
          content,
          coverImage: trimmedCover || undefined,
          images: parsedImages,
        })
        toast.success('Article updated!')
      } else {
        await saveMutation.mutateAsync({
          title,
          category,
          excerpt,
          content,
          coverImage: trimmedCover || undefined,
          images: parsedImages.length > 0 ? parsedImages : undefined,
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
      setImagesText('')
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
        <DialogContent className="max-w-xl">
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
            <FormField label="Content" required>
              <Textarea rows={5} value={content} onChange={(e) => setContent(e.target.value)} required />
            </FormField>
            <FormField
              label="Cover Image URL"
              htmlFor="cms-blog-cover-image"
              hint="Optional. Paste a direct image URL for the article banner."
            >
              <Input
                id="cms-blog-cover-image"
                type="text"
                inputMode="url"
                placeholder="https://example.com/cover.jpg"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
              />
              {coverImage.trim() && (
                <div className="mt-2 max-w-[180px]">
                  <ImagePreviewThumb
                    key={coverImage.trim()}
                    url={coverImage.trim()}
                    alt="Cover image preview"
                    onRemove={() => setCoverImage('')}
                  />
                </div>
              )}
            </FormField>
            <FormField
              label="Gallery Image URLs"
              htmlFor="cms-blog-gallery-images"
              hint="Optional. Enter one image URL per line."
            >
              <Textarea
                id="cms-blog-gallery-images"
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
                      alt={`Gallery image ${idx + 1}`}
                      onRemove={() => handleRemoveGalleryImage(url)}
                    />
                  ))}
                </div>
              )}
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={saveMutation.isPending || updateMutation.isPending}
              >
                {editing ? 'Save Changes' : 'Publish Article'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
