import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  useCmsFaqs,
  useCreateCmsFaq,
  useDeleteCmsFaq,
  useReorderCmsFaqs,
  useToggleFaqPublish,
  useUpdateCmsFaq,
} from '@/api/cmsApi'
import { extract_message } from '@/api/client'
import type { FaqItem } from '@/api/types'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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

export const Route = createFileRoute('/cms/faqs')({
  component: CmsFaqsPage,
})

function CmsFaqsPage() {
  const { data: faqs, isLoading, isError, error, refetch } = useCmsFaqs()
  const createMutation = useCreateCmsFaq()
  const updateMutation = useUpdateCmsFaq()
  const deleteMutation = useDeleteCmsFaq()
  const reorderMutation = useReorderCmsFaqs()
  const toggleMutation = useToggleFaqPublish()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<FaqItem | null>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [category, setCategory] = useState<FaqItem['category']>('Admissions')

  if (isLoading) return <PageLoader label="Loading FAQs..." />
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="FAQs Management"
          description="Manage categorized frequently asked questions displayed on the public FAQ page."
        />
        <ErrorState
          title="Failed to load FAQs"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const items = [...(faqs ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)

  const openCreate = () => {
    setEditing(null)
    setQuestion('')
    setAnswer('')
    setCategory('Admissions')
    setOpen(true)
  }

  const openEdit = (faq: FaqItem) => {
    setEditing(faq)
    setQuestion(faq.question)
    setAnswer(faq.answer)
    setCategory(faq.category)
    setOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim() || !answer.trim()) return
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          faqId: editing.id,
          question,
          answer,
          category,
        })
        toast.success('FAQ updated!')
      } else {
        await createMutation.mutateAsync({
          question,
          answer,
          category,
          isPublished: true,
          sortOrder: items.length + 1,
        })
        toast.success('FAQ added!')
      }
      setEditing(null)
      setQuestion('')
      setAnswer('')
      setOpen(false)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save FAQ'))
    }
  }

  const moveFaq = async (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    try {
      await reorderMutation.mutateAsync(
        next.map((f, idx) => ({ id: f.id, sortOrder: idx + 1 })),
      )
      toast.success('FAQ order updated')
    } catch (err) {
      toast.error(extract_message(err, 'Reorder failed'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="FAQs Management"
        description="Manage categorized frequently asked questions displayed on the public FAQ page."
        actions={
          <Button variant="accent" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add FAQ
          </Button>
        }
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Question</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((faq, idx) => (
              <TableRow key={faq.id}>
                <TableCell className="font-mono text-xs">{faq.sortOrder}</TableCell>
                <TableCell className="font-medium max-w-md">{faq.question}</TableCell>
                <TableCell className="text-sm">{faq.category}</TableCell>
                <TableCell>
                  <StatusBadge status={faq.isPublished ? 'ACTIVE' : 'DRAFT'} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={idx === 0 || reorderMutation.isPending}
                      onClick={() => moveFaq(idx, -1)}
                      title="Move Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={idx === items.length - 1 || reorderMutation.isPending}
                      onClick={() => moveFaq(idx, 1)}
                      title="Move Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={toggleMutation.isPending}
                      onClick={async () => {
                        try {
                          await toggleMutation.mutateAsync({
                            faqId: faq.id,
                            isPublished: !faq.isPublished,
                          })
                          toast.success(faq.isPublished ? 'FAQ unpublished' : 'FAQ published')
                        } catch (err) {
                          toast.error(extract_message(err, 'Failed to toggle publish'))
                        }
                      }}
                    >
                      {faq.isPublished ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEdit(faq)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={deleteMutation.isPending}
                      onClick={async () => {
                        try {
                          await deleteMutation.mutateAsync(faq.id)
                          toast.success('FAQ deleted')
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit FAQ Item' : 'Add FAQ Item'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <FormField label="Category" required>
              <Select value={category} onValueChange={(v) => setCategory(v as FaqItem['category'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admissions">Admissions</SelectItem>
                  <SelectItem value="Visas">Visas</SelectItem>
                  <SelectItem value="Scholarships">Scholarships</SelectItem>
                  <SelectItem value="FESHIA Platform">FESHIA Platform</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Question" required>
              <Input value={question} onChange={(e) => setQuestion(e.target.value)} required />
            </FormField>
            <FormField label="Answer" required>
              <Textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} required />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editing ? 'Save Changes' : 'Save FAQ'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
