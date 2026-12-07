import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useCmsBlogs, useSaveCmsBlog } from '@/api/cmsApi'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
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

function CmsBlogsPage() {
  const { user } = useAuth()
  const { data: blogs, isLoading } = useCmsBlogs()
  const saveMutation = useSaveCmsBlog()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Admissions Guide')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')

  if (isLoading) return <PageLoader label="Loading blogs..." />

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    await saveMutation.mutateAsync({
      title,
      category,
      excerpt,
      content,
      status: 'APPROVED',
      authorId: user?.id ?? 'usr-art-1',
      authorName: user?.name ?? 'Article Admin',
    })
    toast.success('Official article published!')
    setTitle('')
    setExcerpt('')
    setContent('')
    setOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Educational Blogs"
        description="Create and publish official FESHIA educational articles and study abroad guides."
        actions={
          <Button variant="accent" onClick={() => setOpen(true)}>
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
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Publish Official Educational Article</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePublish} className="space-y-4">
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
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={saveMutation.isPending}>
                Publish Article
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
