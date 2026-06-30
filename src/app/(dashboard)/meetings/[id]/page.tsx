// src/app/(dashboard)/meetings/[id]/page.tsx
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Clock, MapPin, Video, Pencil, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn, formatDate, getStatusBadgeColor, getInitials } from '@/lib/utils'
import { READ_ONLY_ROLES } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { MeetingNotesEditor } from '@/components/meetings/meeting-notes-editor'
import { MeetingDetailActions } from '@/components/meetings/meeting-detail-actions'

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('meetings').select('title').eq('id', id).single() as any
  return { title: data?.title ?? 'Meeting' }
}

const STATUS_LABELS: Record<string,string> = { scheduled:'Scheduled', in_progress:'In Progress', completed:'Completed', cancelled:'Cancelled' }

export default async function MeetingDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profileRes, meetingRes, attendeesRes, actionItemsRes, productsRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single() as any,
    supabase.from('meetings').select('*, profiles:facilitator_id(full_name, avatar_url), products:product_id(id,name), projects:project_id(id,name)').eq('id', id).single() as any,
    supabase.from('meeting_attendees').select('*, profiles:user_id(full_name, avatar_url)').eq('meeting_id', id) as any,
    supabase.from('meeting_action_items').select('*, profiles:assignee_id(full_name)').eq('meeting_id', id).order('created_at') as any,
    supabase.from('products').select('id, name').order('name') as any,
    supabase.from('projects').select('id, name').order('name') as any,
  ])

  if (meetingRes.error || !meetingRes.data) notFound()
  const meeting = meetingRes.data as any
  const profile = profileRes.data as { role: string } | null
  const attendees = (attendeesRes.data ?? []) as any[]
  const actionItems = ((actionItemsRes.data ?? []) as any[]).map((a:any) => ({
    id: a.id, description: a.description, status: a.status, due_date: a.due_date,
    assignee_name: Array.isArray(a.profiles) ? (a.profiles[0]?.full_name ?? null) : (a.profiles?.full_name ?? null),
  }))
  const canEdit = !READ_ONLY_ROLES.includes(profile?.role as never)
  const facilitator = Array.isArray(meeting.profiles) ? meeting.profiles[0] : meeting.profiles
  const date = new Date(meeting.scheduled_at)

  return (
    <div className="p-6 animate-fade-in space-y-6 max-w-4xl">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/meetings" className="hover:text-foreground flex items-center gap-1"><ArrowLeft className="h-3.5 w-3.5" />Meetings</Link>
        <span>/</span><span className="text-foreground font-medium truncate">{meeting.title}</span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className={cn('text-xs border-transparent', getStatusBadgeColor(meeting.status))}>{STATUS_LABELS[meeting.status]}</Badge>
          </div>
          <h1 className="text-2xl font-bold">{meeting.title}</h1>
          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1.5 flex-wrap">
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{formatDate(meeting.scheduled_at, { weekday:'short', month:'short', day:'numeric' } as any)} at {date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})} ({meeting.duration_minutes}min)</span>
            {meeting.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{meeting.location}</span>}
            {meeting.meeting_url && <a href={meeting.meeting_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline"><Video className="h-3.5 w-3.5" />Join meeting</a>}
          </div>
        </div>
        {canEdit && <MeetingDetailActions meeting={meeting} products={productsRes.data ?? []} projects={projectsRes.data ?? []} currentUserId={user.id} />}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {meeting.agenda && <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Agenda</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{meeting.agenda}</p></CardContent></Card>}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Notes & Action Items</CardTitle></CardHeader>
            <CardContent>
              <MeetingNotesEditor meetingId={meeting.id} initialNotes={meeting.notes} actionItems={actionItems} canEdit={canEdit} />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Facilitator</CardTitle></CardHeader>
            <CardContent>
              {facilitator && <div className="flex items-center gap-2"><Avatar className="h-7 w-7"><AvatarImage src={facilitator.avatar_url ?? undefined} /><AvatarFallback className="text-xs bg-blue-600 text-white">{getInitials(facilitator.full_name)}</AvatarFallback></Avatar><span className="text-sm">{facilitator.full_name}</span></div>}
            </CardContent>
          </Card>
          {attendees.length > 0 && (
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Attendees ({attendees.length})</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {attendees.map((a:any) => {
                  const p = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles
                  return (
                    <div key={a.id} className="flex items-center gap-2">
                      <Avatar className="h-6 w-6"><AvatarImage src={p?.avatar_url ?? undefined} /><AvatarFallback className="text-[9px] bg-slate-500 text-white">{getInitials(p?.full_name)}</AvatarFallback></Avatar>
                      <span className="text-xs flex-1">{p?.full_name ?? 'Unknown'}</span>
                      <Badge variant="outline" className="text-[9px]">{a.status}</Badge>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
