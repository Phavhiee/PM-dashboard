// src/components/meetings/meeting-notes-editor.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { cn, formatDate } from '@/lib/utils'

interface ActionItem { id: string; description: string; status: string; due_date: string | null; assignee_name: string | null }

interface Props {
  meetingId: string
  initialNotes: string | null
  actionItems: ActionItem[]
  canEdit: boolean
}

export function MeetingNotesEditor({ meetingId, initialNotes, actionItems, canEdit }: Props) {
  const router = useRouter()
  const [notes, setNotes] = useState(initialNotes ?? '')
  const [saving, setSaving] = useState(false)
  const [newItem, setNewItem] = useState('')
  const [addingItem, setAddingItem] = useState(false)

  const saveNotes = async () => {
    setSaving(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('meetings').update({ notes }).eq('id', meetingId)
    if (error) toast.error(error.message); else toast.success('Notes saved')
    setSaving(false); router.refresh()
  }

  const addActionItem = async () => {
    if (!newItem.trim()) return
    setAddingItem(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('meeting_action_items').insert({
      meeting_id: meetingId, description: newItem.trim(), status: 'open',
    })
    if (error) toast.error(error.message); else { setNewItem(''); router.refresh() }
    setAddingItem(false)
  }

  const toggleItem = async (item: ActionItem) => {
    const newStatus = item.status === 'completed' ? 'open' : 'completed'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (createClient().from as any)('meeting_action_items').update({ status: newStatus }).eq('id', item.id)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      {/* Notes */}
      <div className="space-y-2">
        <Textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Write meeting notes here (Markdown supported)…"
          rows={10}
          disabled={!canEdit}
          className="font-mono text-sm"
        />
        {canEdit && (
          <Button size="sm" onClick={saveNotes} disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1.5" />}
            Save Notes
          </Button>
        )}
      </div>

      {/* Action items */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Action Items ({actionItems.filter(a => a.status === 'completed').length}/{actionItems.length})
        </p>
        <div className="space-y-1.5">
          {actionItems.map(item => (
            <div key={item.id} className="flex items-center gap-2">
              <button
                onClick={() => toggleItem(item)}
                disabled={!canEdit}
                className={cn('h-4 w-4 rounded border shrink-0', item.status === 'completed' ? 'bg-green-500 border-green-500' : 'border-muted-foreground/40')}
              />
              <span className={cn('text-sm flex-1', item.status === 'completed' && 'line-through text-muted-foreground')}>
                {item.description}
              </span>
              {item.assignee_name && <span className="text-xs text-muted-foreground shrink-0">{item.assignee_name}</span>}
              {item.due_date && <span className="text-xs text-muted-foreground shrink-0">{formatDate(item.due_date, { month: 'short', day: 'numeric' })}</span>}
            </div>
          ))}
          {canEdit && (
            <div className="flex items-center gap-2 mt-2">
              <Plus className="h-4 w-4 text-muted-foreground shrink-0" />
              <Input
                value={newItem}
                onChange={e => setNewItem(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addActionItem()}
                placeholder="Add action item…"
                className="h-7 text-sm border-0 shadow-none focus-visible:ring-0 px-0"
              />
              {newItem.trim() && <Button size="sm" variant="ghost" className="h-6 px-2" onClick={addActionItem} disabled={addingItem}>Add</Button>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
