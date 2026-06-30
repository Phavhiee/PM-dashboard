// src/components/stakeholders/stakeholders-client.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Copy, Trash2, Link2, Eye, ToggleLeft, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { formatDate, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Portal {
  id: string; title: string; description: string | null; token: string
  is_active: boolean; expires_at: string | null; view_count: number; created_at: string
}

export function StakeholdersClient({ portals, products, projects, appUrl, canCreate }: any) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [selectedProducts, setSelectedProducts] = useState<string[]>([])
  const [selectedProjects, setSelectedProjects] = useState<string[]>([])

  const createPortal = async () => {
    if (!title.trim()) { toast.error('Title is required'); return }
    setCreating(true)
    const { data: { user } } = await createClient().auth.getUser()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('stakeholder_portal_links').insert({
      title: title.trim(), description: desc || null,
      expires_at: expiresAt || null,
      created_by: user?.id,
      product_ids: selectedProducts,
      project_ids: selectedProjects,
    })
    if (error) toast.error(error.message)
    else { toast.success('Portal link created'); setCreateOpen(false); setTitle(''); setDesc(''); router.refresh() }
    setCreating(false)
  }

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(`${appUrl}/portal/${token}`)
    toast.success('Link copied to clipboard')
  }

  const toggleActive = async (portal: Portal) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('stakeholder_portal_links')
      .update({ is_active: !portal.is_active }).eq('id', portal.id)
    if (error) toast.error(error.message); else router.refresh()
  }

  const deletePortal = async (id: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('stakeholder_portal_links').delete().eq('id', id)
    if (error) toast.error(error.message); else { toast.success('Portal deleted'); router.refresh() }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{portals.length} shareable portal link{portals.length !== 1 ? 's' : ''}</p>
        {canCreate && (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />Create Portal Link
          </Button>
        )}
      </div>

      {portals.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed rounded-lg">
          <Link2 className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">No portal links yet</p>
          <p className="text-xs text-muted-foreground text-center max-w-sm">
            Create shareable read-only links for stakeholders — no login required.
          </p>
          {canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Create first link</Button>}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {portals.map((portal: Portal) => (
            <Card key={portal.id} className={cn(!portal.is_active && 'opacity-60')}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm">{portal.title}</CardTitle>
                    {portal.description && <CardDescription className="text-xs mt-0.5">{portal.description}</CardDescription>}
                  </div>
                  <Badge variant="outline" className={cn('text-[10px] shrink-0 border-transparent', portal.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500')}>
                    {portal.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[10px] bg-muted px-2 py-1 rounded truncate font-mono">
                    {appUrl}/portal/{portal.token.slice(0, 16)}…
                  </code>
                  <Button size="sm" variant="outline" className="h-7 text-xs shrink-0" onClick={() => copyLink(portal.token)}>
                    <Copy className="h-3 w-3 mr-1" />Copy
                  </Button>
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span><Eye className="inline h-3 w-3 mr-1" />{portal.view_count} views</span>
                  <span>Created {formatDate(portal.created_at, { month: 'short', day: 'numeric' })}</span>
                  {portal.expires_at && <span>Expires {formatDate(portal.expires_at, { month: 'short', day: 'numeric' })}</span>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" className="h-7 text-xs flex-1" asChild>
                    <a href={`/portal/${portal.token}`} target="_blank" rel="noopener noreferrer">
                      <Eye className="h-3 w-3 mr-1" />Preview
                    </a>
                  </Button>
                  {canCreate && (
                    <>
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => toggleActive(portal)}>
                        <ToggleLeft className="h-3 w-3 mr-1" />{portal.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 text-red-500 p-0" onClick={() => deletePortal(portal.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Portal Link</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Q3 Investor Update" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Read-only view for board members" />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry Date (optional)</Label>
              <Input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
            </div>
            <p className="text-xs text-muted-foreground bg-muted rounded-md p-2">
              The portal shows live portfolio data: products, projects, milestones, releases, and decisions.
              No login required for the recipient.
            </p>
          </div>
          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={createPortal} disabled={creating || !title.trim()}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
