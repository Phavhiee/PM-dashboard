// src/components/tickets/ticket-comments.tsx
// Ticket comment thread with internal/external toggle for support staff.
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { formatRelativeTime, getInitials, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

interface Comment {
  id: string
  content: string
  is_internal: boolean
  created_at: string
  user: { id?: string; full_name: string | null; avatar_url: string | null } | null
}

interface Props {
  ticketId: string
  comments: Comment[]
  currentUserId: string
  canComment: boolean
  isSupport: boolean  // support/PM roles can post internal notes
}

export function TicketComments({ ticketId, comments, currentUserId, canComment, isSupport }: Props) {
  const router = useRouter()
  const [content, setContent]     = useState('')
  const [isInternal, setInternal] = useState(false)
  const [submitting, setSub]      = useState(false)

  const submit = async () => {
    if (!content.trim()) return
    setSub(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('ticket_comments').insert({
      ticket_id: ticketId,
      user_id: currentUserId,
      content: content.trim(),
      is_internal: isInternal,
    })
    if (error) { toast.error(error.message) } else {
      setContent('')
      router.refresh()
    }
    setSub(false)
  }

  return (
    <div className="space-y-4">
      {/* Comment list */}
      {comments.length === 0 && (
        <p className="text-xs text-muted-foreground text-center py-4">No comments yet. Be the first to respond.</p>
      )}
      <div className="space-y-4">
        {comments.map(c => (
          <div key={c.id} className={cn(
            'flex items-start gap-3 rounded-lg p-3',
            c.is_internal ? 'bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40' : ''
          )}>
            <Avatar className="h-7 w-7 shrink-0">
              <AvatarImage src={c.user?.avatar_url ?? undefined} />
              <AvatarFallback className="text-[9px] bg-slate-500 text-white">
                {getInitials(c.user?.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold">{c.user?.full_name ?? 'Unknown'}</span>
                {c.is_internal && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                    <Lock className="h-2.5 w-2.5" /> Internal note
                  </span>
                )}
                <span className="text-[10px] text-muted-foreground">{formatRelativeTime(c.created_at)}</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap mt-1">{c.content}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Add comment */}
      {canComment && (
        <div className={cn('space-y-2 rounded-lg border p-3', isInternal && 'border-amber-200 dark:border-amber-800/40 bg-amber-50/50 dark:bg-amber-950/10')}>
          <Textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder={isInternal ? 'Internal note (not visible to reporters)…' : 'Reply to this ticket…'}
            rows={3}
            className={cn('text-sm resize-none', isInternal && 'border-amber-300 dark:border-amber-700')}
          />
          <div className="flex items-center justify-between">
            {isSupport && (
              <div className="flex items-center gap-2">
                <Switch id="internal" checked={isInternal} onCheckedChange={setInternal} />
                <Label htmlFor="internal" className="text-xs cursor-pointer flex items-center gap-1">
                  <Lock className="h-3 w-3" /> Internal note
                </Label>
              </div>
            )}
            <div className="ml-auto">
              <Button size="sm" onClick={submit} disabled={!content.trim() || submitting}>
                {submitting && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                {isInternal ? 'Add Note' : 'Reply'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
