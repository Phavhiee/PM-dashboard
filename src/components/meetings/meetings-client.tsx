// src/components/meetings/meetings-client.tsx
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, CalendarDays, Clock, MapPin, Video } from 'lucide-react'
import Link from 'next/link'
import { cn, getStatusBadgeColor } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MeetingFormDialog } from './meeting-form-dialog'

const STATUS_LABELS: Record<string,string> = { scheduled:'Scheduled', in_progress:'In Progress', completed:'Completed', cancelled:'Cancelled' }

export function MeetingsClient({ meetings, products, projects, currentUserId, canCreate }: any) {
  const searchParams = useSearchParams()
  const [createOpen, setCreateOpen] = useState(false)
  const [tab, setTab] = useState<'upcoming'|'past'>('upcoming')

  useEffect(() => { if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true) }, [searchParams, canCreate])

  const now = new Date()
  const upcoming = useMemo(() => meetings.filter((m:any) => new Date(m.scheduled_at) >= now && m.status !== 'cancelled').sort((a:any,b:any)=>new Date(a.scheduled_at).getTime()-new Date(b.scheduled_at).getTime()), [meetings])
  const past = useMemo(() => meetings.filter((m:any) => new Date(m.scheduled_at) < now || m.status === 'cancelled').sort((a:any,b:any)=>new Date(b.scheduled_at).getTime()-new Date(a.scheduled_at).getTime()), [meetings])
  const list = tab === 'upcoming' ? upcoming : past

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          <Button variant={tab==='upcoming'?'default':'ghost'} size="sm" onClick={() => setTab('upcoming')}>Upcoming ({upcoming.length})</Button>
          <Button variant={tab==='past'?'default':'ghost'} size="sm" onClick={() => setTab('past')}>Past ({past.length})</Button>
        </div>
        {canCreate && <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Schedule Meeting</Button>}
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed rounded-lg">
          <CalendarDays className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">No {tab} meetings</p>
          {canCreate && tab === 'upcoming' && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Schedule one</Button>}
        </div>
      ) : (
        <div className="space-y-2">
          {list.map((m:any) => {
            const date = new Date(m.scheduled_at)
            return (
              <Link key={m.id} href={`/meetings/${m.id}`}>
                <div className="flex items-center gap-4 rounded-lg border bg-card px-4 py-3 hover:border-primary/50 hover:shadow-sm transition-all">
                  <div className="flex flex-col items-center justify-center w-14 h-14 rounded-lg bg-muted shrink-0">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase">{date.toLocaleDateString('en-US',{month:'short'})}</span>
                    <span className="text-lg font-bold leading-none">{date.getDate()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{m.title}</p>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap mt-0.5">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})} · {m.duration_minutes}min</span>
                      {m.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{m.location}</span>}
                      {m.meeting_url && <span className="flex items-center gap-1"><Video className="h-3 w-3" />Online</span>}
                      {m.product_name && <span>📦 {m.product_name}</span>}
                    </div>
                  </div>
                  <Badge variant="outline" className={cn('text-[10px] border-transparent shrink-0', getStatusBadgeColor(m.status))}>{STATUS_LABELS[m.status]}</Badge>
                </div>
              </Link>
            )
          })}
        </div>
      )}
      <MeetingFormDialog open={createOpen} onOpenChange={setCreateOpen} products={products} projects={projects} currentUserId={currentUserId} />
    </div>
  )
}
