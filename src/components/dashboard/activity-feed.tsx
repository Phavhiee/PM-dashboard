// src/components/dashboard/activity-feed.tsx
import Link from 'next/link'
import {
  CheckSquare, Ticket, ShieldAlert, FolderKanban, Rocket,
  Bell, Package, Users, CalendarDays, GitBranch,
} from 'lucide-react'
import { formatRelativeTime, cn, getStatusBadgeColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { ActivityItem, RecentItem } from '@/lib/dashboard'

// ─── Notification-based feed (when notifications exist) ───────────────────────

const NOTIFICATION_ICONS: Record<string, React.ElementType> = {
  task_assigned:        CheckSquare,
  risk_added:           ShieldAlert,
  deadline_approaching: CalendarDays,
  milestone_reached:    CalendarDays,
  ticket_assigned:      Ticket,
  release_deployed:     Rocket,
  mention:              Users,
  weekly_update:        Bell,
  sla_breach:           Ticket,
  general:              Bell,
}

const NOTIFICATION_COLORS: Record<string, string> = {
  task_assigned:        'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  risk_added:           'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  deadline_approaching: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  milestone_reached:    'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  ticket_assigned:      'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  release_deployed:     'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  sla_breach:           'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  general:              'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
}

function NotificationItem({ item }: { item: ActivityItem }) {
  const Icon = NOTIFICATION_ICONS[item.type] ?? Bell
  const colorClass = NOTIFICATION_COLORS[item.type] ?? NOTIFICATION_COLORS.general

  const content = (
    <div className="flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/50 transition-colors">
      <div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', colorClass)}>
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium truncate">{item.title}</p>
        {item.message && (
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{item.message}</p>
        )}
        <p className="text-[10px] text-muted-foreground mt-0.5">{formatRelativeTime(item.createdAt)}</p>
      </div>
    </div>
  )

  if (item.link) {
    return <Link href={item.link}>{content}</Link>
  }
  return content
}

// ─── Recent items feed (fallback) ─────────────────────────────────────────────

const KIND_ICONS: Record<string, React.ElementType> = {
  task:    CheckSquare,
  ticket:  Ticket,
  risk:    ShieldAlert,
  project: FolderKanban,
  release: Rocket,
}

const KIND_COLORS: Record<string, string> = {
  task:    'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  ticket:  'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  risk:    'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  project: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400',
  release: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
}

const KIND_LABELS: Record<string, string> = {
  task: 'Task', ticket: 'Ticket', risk: 'Risk', project: 'Project', release: 'Release',
}

function RecentItemRow({ item }: { item: RecentItem }) {
  const Icon = KIND_ICONS[item.kind] ?? Package
  const colorClass = KIND_COLORS[item.kind] ?? KIND_COLORS.task

  return (
    <Link href={item.href}>
      <div className="flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/50 transition-colors">
        <div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', colorClass)}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
              {KIND_LABELS[item.kind]}
            </span>
            {item.priority && (
              <Badge
                variant="outline"
                className={cn('text-[9px] px-1 py-0 h-3.5 border-transparent', getStatusBadgeColor(item.priority))}
              >
                {item.priority}
              </Badge>
            )}
          </div>
          <p className="text-xs font-medium truncate mt-0.5">{item.label}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">{formatRelativeTime(item.createdAt)}</p>
        </div>
        <Badge variant="outline" className={cn('text-[9px] shrink-0 px-1.5 py-0 h-4 border-transparent', getStatusBadgeColor(item.status))}>
          {item.status.replace('_', ' ')}
        </Badge>
      </div>
    </Link>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  notifications: ActivityItem[]
  recentItems: RecentItem[]
}

export function ActivityFeed({ notifications, recentItems }: Props) {
  const hasNotifications = notifications.length > 0
  const hasRecent = recentItems.length > 0

  if (!hasNotifications && !hasRecent) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10">
        <Bell className="h-10 w-10 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">No activity yet</p>
        <p className="text-xs text-muted-foreground">Create projects, tasks, or tickets to see activity here.</p>
      </div>
    )
  }

  return (
    <ScrollArea className="h-[360px] -mx-1 px-1">
      <div className="space-y-0.5">
        {hasNotifications
          ? notifications.map((n) => <NotificationItem key={n.id} item={n} />)
          : recentItems.map((r) => <RecentItemRow key={r.id} item={r} />)
        }
      </div>
    </ScrollArea>
  )
}
