// src/components/docs/document-detail-actions.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { DocumentFormDialog } from './document-form-dialog'

export function DocumentDetailActions({ doc, products, projects, currentUserId }: any) {
  const router = useRouter()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('documents').delete().eq('id', doc.id)
    if (error) { toast.error(error.message); setDeleting(false); return }
    toast.success('Document deleted'); router.push('/docs'); router.refresh()
  }

  return (
    <>
      <div className="flex gap-2 shrink-0">
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}><Pencil className="h-3.5 w-3.5 mr-1.5" />Edit</Button>
        <Button variant="outline" size="sm" className="text-red-600 border-red-200" onClick={() => setDeleteOpen(true)}><Trash2 className="h-3.5 w-3.5 mr-1.5" />Delete</Button>
      </div>
      <DocumentFormDialog open={editOpen} onOpenChange={setEditOpen} products={products} projects={projects} currentUserId={currentUserId} doc={doc} />
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete document?</DialogTitle><DialogDescription>Permanently deletes <strong>{doc.title}</strong> and all version history.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>{deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
