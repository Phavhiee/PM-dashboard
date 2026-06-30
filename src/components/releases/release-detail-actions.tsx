// src/components/releases/release-detail-actions.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ReleaseFormDialog } from './release-form-dialog'

export function ReleaseDetailActions({ release, products, projects, currentUserId }: any) {
  const router = useRouter()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [itemOpen, setItemOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [itemTitle, setItemTitle] = useState('')
  const [itemType, setItemType] = useState('feature')
  const [savingItem, setSavingItem] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('releases').delete().eq('id', release.id)
    if (error) { toast.error(error.message); setDeleting(false); return }
    toast.success('Release deleted'); router.push('/releases'); router.refresh()
  }

  const addItem = async () => {
    if (!itemTitle.trim()) return
    setSavingItem(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('release_items').insert({
      release_id: release.id, title: itemTitle.trim(), type: itemType,
    })
    if (error) toast.error(error.message); else { toast.success('Item added'); setItemTitle(''); setItemOpen(false); router.refresh() }
    setSavingItem(false)
  }

  return (
    <>
      <div className="flex gap-2 shrink-0 flex-wrap">
        <Button variant="outline" size="sm" onClick={() => setItemOpen(true)}><Plus className="h-3.5 w-3.5 mr-1.5" />Item</Button>
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}><Pencil className="h-3.5 w-3.5 mr-1.5" />Edit</Button>
        <Button variant="outline" size="sm" className="text-red-600 border-red-200" onClick={() => setDeleteOpen(true)}><Trash2 className="h-3.5 w-3.5 mr-1.5" />Delete</Button>
      </div>

      <ReleaseFormDialog open={editOpen} onOpenChange={setEditOpen} products={products} projects={projects} currentUserId={currentUserId} release={release} />

      <Dialog open={itemOpen} onOpenChange={setItemOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Release Item</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Title</Label><Input value={itemTitle} onChange={e => setItemTitle(e.target.value)} placeholder="What's included?" /></div>
            <div className="space-y-1.5"><Label>Type</Label>
              <Select value={itemType} onValueChange={setItemType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="feature">Feature</SelectItem><SelectItem value="bug_fix">Bug Fix</SelectItem>
                  <SelectItem value="improvement">Improvement</SelectItem><SelectItem value="breaking_change">Breaking Change</SelectItem>
                  <SelectItem value="security">Security</SelectItem><SelectItem value="chore">Chore</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemOpen(false)}>Cancel</Button>
            <Button onClick={addItem} disabled={savingItem || !itemTitle.trim()}>{savingItem && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete release?</DialogTitle><DialogDescription>Permanently deletes <strong>{release.name}</strong> and its items.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>{deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
