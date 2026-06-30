// src/components/decisions/decisions-client.tsx
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, GitBranch, Search, Pencil, Trash2 } from 'lucide-react'
import { cn, formatDate, getStatusBadgeColor, getPriorityBadge } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { DecisionFormDialog } from './decision-form-dialog'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'

const STATUS_LABELS: Record<string,string> = { proposed:'Proposed', decided:'Decided', implemented:'Implemented', reversed:'Reversed' }

export function DecisionsClient({ decisions, products, projects, currentUserId, canCreate }: any) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [editDecision, setEditDecision] = useState<any>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => { if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true) }, [searchParams, canCreate])

  const filtered = useMemo(() => decisions.filter((d:any) => !search || d.title.toLowerCase().includes(search.toLowerCase())), [decisions, search])

  const handleDelete = async () => {
    if (!deleteId) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('decisions').delete().eq('id', deleteId)
    if (error) toast.error(error.message); else { toast.success('Decision deleted'); router.refresh() }
    setDeleteId(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search decisions…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9" /></div>
        {canCreate && <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Log Decision</Button>}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed rounded-lg">
          <GitBranch className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">No decisions logged</p>
          {canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Log first decision</Button>}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((d:any) => (
            <div key={d.id} className="flex items-start gap-3 rounded-lg border bg-card px-4 py-3">
              <GitBranch className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <p className="text-sm font-medium">{d.title}</p>
                  <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(d.status))}>{STATUS_LABELS[d.status]}</Badge>
                  <Badge variant="outline" className={cn('text-[10px] border-transparent', getPriorityBadge(d.impact))}>{d.impact} impact</Badge>
                </div>
                {d.reason && <p className="text-xs text-muted-foreground line-clamp-2 mb-1">{d.reason}</p>}
                <p className="text-[11px] text-muted-foreground">{formatDate(d.decision_date)} · {d.owner_name ?? 'Unknown'}{d.product_name ? ` · ${d.product_name}` : ''}{d.project_name ? ` · ${d.project_name}` : ''}</p>
              </div>
              {canCreate && (
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditDecision(d)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => setDeleteId(d.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <DecisionFormDialog open={createOpen} onOpenChange={setCreateOpen} products={products} projects={projects} currentUserId={currentUserId} />
      {editDecision && <DecisionFormDialog open={!!editDecision} onOpenChange={(v:boolean) => !v && setEditDecision(null)} products={products} projects={projects} currentUserId={currentUserId} decision={editDecision} />}
      <Dialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete decision?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button><Button variant="destructive" onClick={handleDelete}>Delete</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
