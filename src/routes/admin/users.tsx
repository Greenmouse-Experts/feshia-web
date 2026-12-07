import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  useAdminUsers,
  useCreateAdminUser,
  useToggleUserStatus,
} from '@/api/adminApi'
import type { UserRole } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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

export const Route = createFileRoute('/admin/users')({
  component: AdminUsersPage,
})

function AdminUsersPage() {
  const { user: actor } = useAuth()
  const { data: users, isLoading } = useAdminUsers()
  const createMutation = useCreateAdminUser()
  const toggleMutation = useToggleUserStatus()

  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<UserRole>('CUSTOMER_REP')

  if (isLoading) return <PageLoader label="Loading users..." />

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createMutation.mutateAsync({
        name,
        email,
        phone,
        role,
        actorId: actor?.id ?? 'usr-super-1',
        actorName: actor?.name ?? 'Super Admin',
      })
      toast.success('Admin account created!')
      setName('')
      setEmail('')
      setPhone('')
      setOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create user')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="User & Role Management (RBAC)"
        description="Create administrative accounts, assign roles, and activate or deactivate platform access."
        actions={
          <Button variant="accent" onClick={() => setOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Create Admin User
          </Button>
        }
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(users ?? []).map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">{u.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                <TableCell>
                  <Badge variant="outline">{u.role}</Badge>
                </TableCell>
                <TableCell>
                  <StatusBadge status={u.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={u.id === actor?.id}
                    onClick={() =>
                      toggleMutation.mutate({
                        userId: u.id,
                        actorId: actor?.id ?? 'usr-super-1',
                        actorName: actor?.name ?? 'Super Admin',
                      })
                    }
                  >
                    {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Administrative Account</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Full Name" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
            <FormField label="Email Address" required>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </FormField>
            <FormField label="Phone Number" required>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </FormField>
            <FormField label="Role" required>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CUSTOMER_REP">Customer Representative Admin</SelectItem>
                  <SelectItem value="APPLICATION_ADMIN">Application Admin</SelectItem>
                  <SelectItem value="ARTICLE_ADMIN">Article Admin</SelectItem>
                  <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={createMutation.isPending}>
                Create Account
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
