// src/components/notifications/notifications-client.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { formatRelativeTime, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

const TYPE_ICONS: Record<string,string> = {
  task_assigned:'📋', risk_added:'⚠️', deadline_approaching:'⏰', milestone_reached:'🎯',
  ticket_assigned:'🎫', release_deployed:'🚀', mention:'💬', weekly_update:'📊', sla_breach:'🔥', general:'🔔',
}

interface Notification { id: string; type: string; title: string; message: string | null; is_read: boolean; link: string | null; created_at: string }

export function NotificationsClient({ notifications: initial }: { notifications: Notification[] }) {
  const router = useRouter()
  const [notifications, setNotifications] = useState(initial)
  const [filter, setFilter] = useState<'all'|'unread'>('all')

  const markRead = async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (createClient().from as any)('notifications').update({ is_read: true }).eq('id', id)
  }

  const markAllRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id)
    if (unreadIds.length === 0) return
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (createClient().from as any)('notifications').update({ is_read: true }).in('id', unreadIds)
    if (error) toast.error(error.message); else { toast.success('All marked as read'); router.refresh() }
  }

  const deleteNotif = async (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (createClient().from as any)('notifications').delete().eq('id', id)
  }

  const filtered = filter === 'unread' ? notifications.filter(n => !n.is_read) : notifications
  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          <Button variant={filter==='all'?'default':'ghost'} size="sm" onClick={() => setFilter('all')}>All ({notifications.length})</Button>
          <Button variant={filter==='unread'?'default':'ghost'} size="sm" onClick={() => setFilter('unread')}>Unread ({unreadCount})</Button>
        </div>
        {unreadCount > 0 && <Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="h-3.5 w-3.5 mr-1.5" />Mark all read</Button>}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 border border-dashed rounded-lg">
          <Bell className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">{filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}</p>
          <p className="text-xs text-muted-foreground">You'll see updates here when tasks are assigned, risks are added, or deadlines approach.</p>
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map(n => (
            <div key={n.id} className={cn('group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors', !n.is_read ? 'bg-blue-50/50 dark:bg-blue-950/20' : 'hover:bg-muted/50')}>
              <span className="text-base shrink-0 mt-0.5">{TYPE_ICONS[n.type] ?? '🔔'}</span>
              <Link href={n.link ?? '#'} onClick={() => !n.is_read && markRead(n.id)} className="flex-1 min-w-0">
                <p className={cn('text-sm', !n.is_read && 'font-semibold')}>{n.title}</p>
                {n.message && <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>}
                <p className="text-[10px] text-muted-foreground mt-1">{formatRelativeTime(n.created_at)}</p>
              </Link>
              <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                {!n.is_read && <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => markRead(n.id)} title="Mark read"><Check className="h-3 w-3" /></Button>}
                <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => deleteNotif(n.id)} title="Delete"><Trash2 className="h-3 w-3" /></Button>
              </div>
              {!n.is_read && <div className="h-2 w-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
