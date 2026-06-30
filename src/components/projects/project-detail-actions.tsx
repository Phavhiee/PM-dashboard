// src/components/projects/project-detail-actions.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { ProjectFormDialog } from './project-form-dialog'
import { MilestoneFormDialog } from './milestone-form-dialog'

interface ProjectForEdit {
  id: string; name: string; description: string | null; product_id: string | null
  status: string; priority: string; start_date: string | null; end_date: string | null
  budget: number | null; goals: string | null
}

interface Props {
  project: ProjectForEdit
  products: { id: string; name: string }[]
  canEdit: boolean
  showAddMilestone?: boolean
}

export function ProjectDetailActions({ project, products, canEdit, showAddMilestone = true }: Props) {
  const router = useRouter()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [milestoneOpen, setMilestoneOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from('projects').delete().eq('id', project.id)
    if (error) { toast.error(error.message); setDeleting(false); return }
    toast.success('Project deleted')
    router.push('/projects')
    router.refresh()
  }

  return (
    <>
      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        {showAddMilestone && canEdit && (
          <Button variant="outline" size="sm" onClick={() => setMilestoneOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Milestone
          </Button>
        )}
        {canEdit && (
          <>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
            </Button>
            <Button
              variant="outline" size="sm"
              className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/40"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
            </Button>
          </>
        )}
      </div>

      <ProjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        products={products}
        project={project}
      />

      <MilestoneFormDialog
        open={milestoneOpen}
        onOpenChange={setMilestoneOpen}
        projectId={project.id}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete project?</DialogTitle>
            <DialogDescription>
              This will permanently delete <strong>{project.name}</strong>. Tasks linked to this project will be unlinked.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
