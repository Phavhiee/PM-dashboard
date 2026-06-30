// src/components/projects/project-kanban.tsx
// Kanban board showing projects grouped by status.
// Read-only status columns; click a card to open the detail page.
'use client'

import Link from 'next/link'
import { cn, getPriorityBadge, formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PROJECT_STATUS_COLORS } from '@/lib/dashboard'

interface ProjectRow {
  id: string; name: string; status: string; priority: string
  completion_percentage: number; end_date: string | null
  product_name: string | null; owner_name: string | null
}

const COLUMNS = [
  { key: 'planning',  label: 'Planning' },
  { key: 'active',    label: 'Active' },
  { key: 'at_risk',   label: 'At Risk' },
  { key: 'delayed',   label: 'Delayed' },
  { key: 'completed', label: 'Completed' },
]

interface Props {
  projects: ProjectRow[]
}

export function ProjectKanban({ projects }: Props) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1">
      {COLUMNS.map((col) => {
        const colProjects = projects.filter((p) => p.status === col.key)
        const color = PROJECT_STATUS_COLORS[col.key] ?? '#94a3b8'

        return (
          <div key={col.key} className="flex flex-col gap-2 min-w-[240px] w-[240px] shrink-0">
            {/* Column header */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-xs font-semibold">{col.label}</span>
              </div>
              <span className="text-xs text-muted-foreground bg-muted rounded-full px-1.5 py-0.5">
                {colProjects.length}
              </span>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-2">
              {colProjects.length === 0 && (
                <div className="rounded-lg border border-dashed py-6 flex items-center justify-center">
                  <p className="text-[11px] text-muted-foreground">No projects</p>
                </div>
              )}
              {colProjects.map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`}>
                  <div className="rounded-lg border bg-card p-3 hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer">
                    {/* Priority + name */}
                    <div className="flex items-start justify-between gap-1.5 mb-2">
                      <p className="text-xs font-semibold leading-snug line-clamp-2">{p.name}</p>
                      <Badge
                        variant="outline"
                        className={cn('text-[9px] px-1 py-0 h-4 shrink-0 border-transparent mt-0.5', getPriorityBadge(p.priority))}
                      >
                        {p.priority}
                      </Badge>
                    </div>

                    {/* Progress */}
                    <div className="flex items-center gap-2 mb-2">
                      <Progress
                        value={p.completion_percentage}
                        className={cn(
                          'flex-1 h-1',
                          p.status === 'at_risk' || p.status === 'delayed' ? '[&>div]:bg-orange-500' :
                          p.status === 'completed' ? '[&>div]:bg-green-500' : ''
                        )}
                      />
                      <span className="text-[10px] text-muted-foreground shrink-0 font-medium">
                        {p.completion_percentage}%
                      </span>
                    </div>

                    {/* Meta */}
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      {p.product_name ? (
                        <span className="truncate max-w-[120px]">📦 {p.product_name}</span>
                      ) : <span />}
                      {p.end_date && (
                        <span className={cn(
                          'shrink-0',
                          new Date(p.end_date) < new Date() && p.status !== 'completed'
                            ? 'text-red-500 font-medium'
                            : ''
                        )}>
                          {formatDate(p.end_date, { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
