// src/components/dashboard/milestones-widget.tsx
import Link from 'next/link'
import { CalendarDays, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { UpcomingMilestone } from '@/lib/dashboard'

interface Props {
  milestones: UpcomingMilestone[]
}

function dayLabel(days: number, isOverdue: boolean): { text: string; className: string } {
  if (isOverdue) return { text: `${Math.abs(days)}d overdue`, className: 'text-red-500 font-semibold' }
  if (days === 0) return { text: 'Today', className: 'text-orange-500 font-semibold' }
  if (days === 1) return { text: 'Tomorrow', className: 'text-orange-400 font-semibold' }
  if (days <= 3)  return { text: `${days}d`, className: 'text-yellow-500 font-semibold' }
  return { text: `${days}d`, className: 'text-muted-foreground' }
}

export function MilestonesWidget({ milestones }: Props) {
  if (milestones.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-6">
        <CalendarDays className="h-8 w-8 text-muted-foreground/40" />
        <p className="text-xs text-muted-foreground">No upcoming milestones in the next 14 days</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {milestones.map((m) => {
        const { text, className: dayClass } = dayLabel(m.daysUntil, m.isOverdue)
        return (
          <div key={m.id} className="flex items-start gap-2.5 rounded-lg px-2 py-2 hover:bg-muted/50 transition-colors">
            {m.isOverdue ? (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
            ) : (
              <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{m.name}</p>
              {m.projectName && (
                <p className="truncate text-[10px] text-muted-foreground">{m.projectName}</p>
              )}
            </div>
            <span className={cn('shrink-0 text-[11px]', dayClass)}>{text}</span>
          </div>
        )
      })}

      <Link href="/projects" className="block pt-1 text-center text-xs text-primary hover:underline">
        View all milestones →
      </Link>
    </div>
  )
}
