// src/components/risks/risk-detail-actions.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { RiskFormDialog } from './risk-form-dialog'

interface Props {
  risk: any
  products: any[]; projects: any[]; profiles: any[]; currentUserId: string
}

export function RiskDetailActions({ risk, products, projects, profiles, currentUserId }: Props) {
  const router = useRouter()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('risks').delete().eq('id', risk.id)
    if (error) { toast.error(error.message); setDeleting(false); return }
    toast.success('Risk deleted'); router.push('/risks'); router.refresh()
  }

  return (
    <>
      <div className="flex gap-2 shrink-0">
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}><Pencil className="h-3.5 w-3.5 mr-1.5" />Edit</Button>
        <Button variant="outline" size="sm" className="text-red-600 border-red-200" onClick={() => setDeleteOpen(true)}><Trash2 className="h-3.5 w-3.5 mr-1.5" />Delete</Button>
      </div>
      <RiskFormDialog open={editOpen} onOpenChange={setEditOpen} products={products} projects={projects} profiles={profiles} currentUserId={currentUserId} risk={risk} />
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete risk?</DialogTitle><DialogDescription>This will permanently remove <strong>{risk.title}</strong>.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>{deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
