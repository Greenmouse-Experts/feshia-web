import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { KeyRound, MailCheck, Pencil, Search, Trash2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  useAdminUsers,
  useCreateAdminUser,
  useDeleteAdminUser,
  useResendUserVerification,
  useToggleUserStatus,
  useUpdateAdminUser,
} from '@/api/adminApi'
import { extract_message } from '@/api/client'
import type { User, UserRole, UserStatus } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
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

export const Route = createFileRoute('/admin/users')({
  component: AdminUsersPage,
})

function AdminUsersPage() {
  const { user: actor } = useAuth()
  const { data: users, isLoading, isError, error, refetch } = useAdminUsers()
  const createMutation = useCreateAdminUser()
  const updateMutation = useUpdateAdminUser()
  const deleteMutation = useDeleteAdminUser()
  const toggleMutation = useToggleUserStatus()
  const resendMutation = useResendUserVerification()
  const [resendingUserId, setResendingUserId] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | UserStatus>('ALL')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('CUSTOMER_REP')

  if (isLoading) return <PageLoader label="Loading users..." />
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="User & Role Management (RBAC)"
          description="Create, edit, activate, deactivate, suspend, or delete platform accounts and assign RBAC roles."
        />
        <ErrorState
          title="Failed to load users"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const filteredUsers = (users ?? []).filter((u) => {
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter
    const currentStatus = u.status ?? 'ACTIVE'
    const matchesStatus = statusFilter === 'ALL' || currentStatus === statusFilter
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    return matchesRole && matchesStatus && matchesSearch
  })

  const openCreate = () => {
    setEditing(null)
    setName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setRole('CUSTOMER_REP')
    setOpen(true)
  }

  const openEdit = (u: User) => {
    setEditing(u)
    setName(u.name)
    setEmail(u.email)
    setPhone(u.phone ?? '')
    setPassword('')
    setRole(u.role)
    setOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          userId: editing.id,
          name,
          phone,
          role,
        })
        toast.success('User account updated!')
      } else {
        await createMutation.mutateAsync({
          name,
          email,
          phone,
          password,
          role,
          actorId: actor?.id ?? '',
          actorName: actor?.name ?? 'Super Admin',
        })
        toast.success('Admin account created. Verification email sent; user starts INACTIVE until verified.')
      }
      setEditing(null)
      setName('')
      setEmail('')
      setPhone('')
      setPassword('')
      setOpen(false)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save user'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="User & Role Management (RBAC)"
        description="Create, edit, activate, deactivate, suspend, or delete platform accounts and assign RBAC roles."
        actions={
          <Button variant="accent" onClick={openCreate}>
            <UserPlus className="h-4 w-4" />
            Create Admin User
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-52">
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
              <SelectItem value="CUSTOMER_REP">Customer Rep</SelectItem>
              <SelectItem value="APPLICATION_ADMIN">Application Admin</SelectItem>
              <SelectItem value="ARTICLE_ADMIN">Article Admin</SelectItem>
              <SelectItem value="REGISTERED_STUDENT">Registered Student</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-44">
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as 'ALL' | UserStatus)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">ACTIVE</SelectItem>
              <SelectItem value="INACTIVE">INACTIVE</SelectItem>
              <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Verification</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((u) => {
              const currentStatus: UserStatus = u.status ?? 'ACTIVE'
              const isSelf = u.id === actor?.id
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">
                    <p>{u.name}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{u.id}</p>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {u.phone ?? '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{u.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={currentStatus} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {u.emailVerifiedAt ? (
                        <Badge
                          variant="success"
                          title={`Verified on ${new Date(u.emailVerifiedAt).toLocaleString()}`}
                        >
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="warning">Unverified</Badge>
                      )}
                      {u.mustChangePassword && (
                        <Badge variant="secondary" className="gap-1">
                          <KeyRound className="h-3 w-3" />
                          Temp password
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {!u.emailVerifiedAt && (
                        <Button
                          size="sm"
                          variant="outline"
                          title="Resend verification email"
                          disabled={resendingUserId === u.id && resendMutation.isPending}
                          onClick={async () => {
                            setResendingUserId(u.id)
                            try {
                              const res = await resendMutation.mutateAsync(u.id)
                              toast.success(res?.message ?? 'Verification email resent')
                            } catch (err) {
                              toast.error(extract_message(err, 'Failed to resend verification email'))
                            } finally {
                              setResendingUserId(null)
                            }
                          }}
                        >
                          <MailCheck className="mr-1 h-3.5 w-3.5" />
                          {resendingUserId === u.id && resendMutation.isPending
                            ? 'Sending...'
                            : 'Resend'}
                        </Button>
                      )}
                      <Select
                        value={currentStatus}
                        disabled={isSelf || toggleMutation.isPending}
                        onValueChange={async (value) => {
                          const nextStatus = value as UserStatus
                          if (nextStatus === currentStatus) return
                          try {
                            await toggleMutation.mutateAsync({
                              userId: u.id,
                              nextStatus,
                            })
                            toast.success(`User status updated to ${nextStatus}`)
                          } catch (err) {
                            toast.error(extract_message(err, 'Status update failed'))
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                          <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                          <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isSelf || deleteMutation.isPending}
                        onClick={async () => {
                          try {
                            await deleteMutation.mutateAsync(u.id)
                            toast.success('User deleted')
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
              )
            })}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Update User Account' : 'Create Administrative Account'}
            </DialogTitle>
            {!editing && (
              <DialogDescription>
                New admin accounts start as INACTIVE until the user verifies their email via the onboarding link and updates their temporary password.
              </DialogDescription>
            )}
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <FormField label="Full Name" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
            {!editing && (
              <FormField label="Email Address" required>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </FormField>
            )}
            <FormField label="Phone Number" required>
              <Input
                placeholder="+2348099990001"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </FormField>
            {!editing && (
              <FormField label="Initial Password" required>
                <Input
                  type="password"
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </FormField>
            )}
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
              <Button
                type="submit"
                variant="accent"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editing
                  ? updateMutation.isPending
                    ? 'Saving...'
                    : 'Save Changes'
                  : createMutation.isPending
                    ? 'Creating...'
                    : 'Create Account'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
