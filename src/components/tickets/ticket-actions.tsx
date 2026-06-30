// src/components/tickets/ticket-actions.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, CheckCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { TicketFormDialog } from './ticket-form-dialog'

interface TicketForEdit {
  id: string; title: string; description: string | null; type: string; priority: string
  severity: string; status: string; product_id: string | null; project_id: string | null
  assignee_id: string | null; environment: string | null
  steps_to_reproduce: string | null; expected_behaviour: string | null; actual_behaviour: string | null
}

interface Props {
  ticket: TicketForEdit
  products: { id: string; name: string }[]
  projects: { id: string; name: string }[]
  profiles: { id: string; full_name: string | null }[]
  currentUserId: string
}

export function TicketActions({ ticket, products, projects, profiles, currentUserId }: Props) {
  const router = useRouter()
  const [editOpen, setEditOpen]     = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting]     = useState(false)
  const [resolving, setResolving]   = useState(false)
  const isResolved = ['resolved','closed'].includes(ticket.status)

  const handleResolve = async () => {
    setResolving(true)
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from as any)('tickets')
      .update({ status: 'resolved', resolved_at: new Date().toISOString() })
      .eq('id', ticket.id)
    if (error) { toast.error(error.message) } else { toast.success('Ticket resolved'); router.refresh() }
    setResolving(false)
  }

  const handleDelete = async () => {
    setDeleting(true)
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from as any)('tickets').delete().eq('id', ticket.id)
    if (error) { toast.error(error.message); setDeleting(false); return }
    toast.success('Ticket deleted')
    router.push('/tickets')
    router.refresh()
  }

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        {!isResolved && (
          <Button variant="outline" size="sm" onClick={handleResolve} disabled={resolving}
            className="text-green-600 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-950/40">
            {resolving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <CheckCircle className="h-3.5 w-3.5 mr-1.5" />}
            Resolve
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
        </Button>
        <Button variant="outline" size="sm"
          className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/40"
          onClick={() => setDeleteOpen(true)}>
          <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
        </Button>
      </div>

      <TicketFormDialog
        open={editOpen} onOpenChange={setEditOpen}
        products={products} projects={projects} profiles={profiles}
        currentUserId={currentUserId} ticket={ticket}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete ticket?</DialogTitle>
            <DialogDescription>
              This will permanently delete <strong>{ticket.title}</strong> and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
